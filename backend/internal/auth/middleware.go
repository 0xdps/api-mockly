package auth

import (
	"context"
	"encoding/json"
	"log"
	"net/http"
	"strings"
	"time"

	"github.com/0xdps/api-mock/go/internal/store"
	"github.com/redis/go-redis/v9"
)

// SessionMiddleware validates a nube-auth Bearer token on every request.
// Unauthenticated requests receive a 401.
func SessionMiddleware(nube *NubeClient, rdb *redis.Client) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			token := extractBearer(r)
			if token == "" {
				respondUnauth(w, "missing Authorization header")
				return
			}

			user, err := resolveSession(r.Context(), nube, rdb, token)
			if err != nil {
				log.Printf("NubeAuth session validation failed: %v", err)
				respondJSON(w, http.StatusBadGateway, map[string]string{"error": "auth service error"})
				return
			}
			if user == nil {
				respondUnauth(w, "invalid or expired token")
				return
			}

			w.Header().Set("Cache-Control", "no-store")
			next.ServeHTTP(w, r.WithContext(WithNubeUser(r.Context(), user)))
		})
	}
}

type APIKeyLookup interface {
	GetByRawKey(context.Context, string) (*store.APIKey, error)
}

// APIKeyMiddleware validates an API key sent via X-API-Key or Authorization.
// Unauthenticated requests receive a 401.
func APIKeyMiddleware(keys APIKeyLookup, rdb *redis.Client) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			raw := extractAPIKey(r)
			if raw == "" {
				respondUnauth(w, "missing API key — provide X-API-Key or Authorization: Bearer")
				return
			}

			apiKey, err := resolveAPIKey(r.Context(), keys, rdb, raw)
			if err != nil {
				respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "key lookup error"})
				return
			}
			if apiKey == nil {
				respondUnauth(w, "invalid or revoked API key")
				return
			}

			w.Header().Set("Cache-Control", "no-store")
			next.ServeHTTP(w, r.WithContext(WithAPIKey(r.Context(), apiKey)))
		})
	}
}

// RequirePersonalKey rejects access keys, which owners share with people who
// may not have an account. Run it after APIKeyMiddleware.
func RequirePersonalKey(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if key := GetAPIKey(r.Context()); key == nil || key.Type != "personal" {
			respondJSON(w, http.StatusForbidden, map[string]string{"error": "a personal API key (mk_) is required"})
			return
		}
		next.ServeHTTP(w, r)
	})
}

// ── helpers ───────────────────────────────────────────────────────────────────

func extractBearer(r *http.Request) string {
	v := r.Header.Get("Authorization")
	if strings.HasPrefix(v, "Bearer ") {
		return strings.TrimPrefix(v, "Bearer ")
	}
	return ""
}

func extractAPIKey(r *http.Request) string {
	if k := r.Header.Get("X-API-Key"); k != "" {
		return k
	}
	return extractBearer(r)
}

// resolveSession checks Redis first (30 s TTL) then calls nube-auth.
func resolveSession(ctx context.Context, nube *NubeClient, rdb *redis.Client, token string) (*NubeUser, error) {
	cacheKey := "session:" + store.HashKey(token)

	if rdb != nil {
		if cached, err := rdb.Get(ctx, cacheKey).Result(); err == nil {
			var u NubeUser
			if json.Unmarshal([]byte(cached), &u) == nil {
				return &u, nil
			}
		}
	}

	user, err := nube.ValidateSession(ctx, token)
	if err != nil || user == nil {
		return user, err
	}

	if rdb != nil {
		if b, err := json.Marshal(user); err == nil {
			_ = rdb.Set(ctx, cacheKey, b, 30*time.Second).Err()
		}
	}
	return user, nil
}

// resolveAPIKey checks Redis first (60 s TTL) then queries persistent storage.
func resolveAPIKey(ctx context.Context, keys APIKeyLookup, rdb *redis.Client, raw string) (*APIKeyContext, error) {
	cacheKey := "apikey:" + store.HashKey(raw)

	if rdb != nil {
		if cached, err := rdb.Get(ctx, cacheKey).Result(); err == nil {
			var k APIKeyContext
			if json.Unmarshal([]byte(cached), &k) == nil {
				return &k, nil
			}
		}
	}

	k, err := keys.GetByRawKey(ctx, raw)
	if err != nil || k == nil {
		return nil, err
	}

	kctx := &APIKeyContext{KeyID: k.ID, UserID: k.UserID, Type: k.Type}

	if rdb != nil {
		if b, err := json.Marshal(kctx); err == nil {
			_ = rdb.Set(ctx, cacheKey, b, 60*time.Second).Err()
		}
	}
	return kctx, nil
}

func respondUnauth(w http.ResponseWriter, msg string) {
	respondJSON(w, http.StatusUnauthorized, map[string]string{"error": msg})
}

func respondJSON(w http.ResponseWriter, code int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(code)
	_ = json.NewEncoder(w).Encode(v)
}
