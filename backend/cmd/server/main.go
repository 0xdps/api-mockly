package main

import (
	"encoding/json"
	"log"
	"net/http"
	"os"
	"strconv"
	"strings"

	"github.com/0xdps/api-mock/go/internal/app"
	"github.com/0xdps/api-mock/go/internal/auth"
	"github.com/0xdps/api-mock/go/internal/cache"
	"github.com/0xdps/api-mock/go/internal/handlers"
	"github.com/0xdps/api-mock/go/internal/middleware"
	"github.com/0xdps/api-mock/go/internal/ratelimit"
	"github.com/0xdps/api-mock/go/internal/redisstore"
	"github.com/0xdps/api-mock/go/internal/schema"
	"github.com/0xdps/api-mock/go/internal/store"
	"github.com/go-chi/chi/v5"
	chimiddleware "github.com/go-chi/chi/v5/middleware"
)

func main() {
	// Load schemas from embedded files
	registry := schema.NewRegistry()
	if err := registry.LoadEmbeddedSchemas(); err != nil {
		log.Fatalf("Failed to load embedded schemas: %v", err)
	}

	log.Printf("Loaded %d schemas: %v", len(registry.Schemas), registry.GetAllResourceNames())

	var redisStore *redisstore.Store
	if getEnvBool("REDIS_ENABLED", false) {
		redisConfig := redisstore.Config{
			URL: getEnvString("REDIS_URL", "redis://localhost:6379/0"),
		}
		var err error
		redisStore, err = redisstore.NewStore(redisConfig)
		if err != nil {
			log.Printf("Redis unavailable: %v", err)
		} else {
			defer redisStore.Close()
		}
	}

	// ── Persistent store (MesaHub) ──────────────────────────────────────────
	var (
		accounts              *handlers.AccountHandlers
		userHandlers          *handlers.UserHandlers
		templateAccessHandler *handlers.TemplateAccessHandler
		sessionMiddleware     func(http.Handler) http.Handler
		apiKeyMiddleware      func(http.Handler) http.Handler
	)

	mesahubURL := getEnvString("MESAHUB_URL", "")
	if mesahubURL != "" {
		dbStore, err := store.New(mesahubURL)
		if err != nil {
			log.Fatalf("Failed to connect to MesaHub: %v", err)
		}
		log.Printf("✅ Connected to MesaHub")

		storeUsers := store.NewUsers(dbStore.DB())
		storeTemplates := store.NewTemplates(dbStore.DB())
		storeAPIKeys := store.NewAPIKeys(dbStore.DB())
		storeUsageLogs := store.NewUsageLogs(dbStore.DB())

		// nube-auth client
		nubeGatewayURL := getEnvString("NUBE_GATEWAY_URL", "https://api.nubeauth.com")
		nubeClient := auth.NewNubeClient(nubeGatewayURL)
		log.Printf("✅ nube-auth client configured: %s", nubeGatewayURL)

		// Redis client for auth + rate limiting (reuse existing connection)
		var rdb interface {
			Allow(ctx interface{}, key string, rpm int) (bool, error)
		}
		_ = rdb // rate limiter is wired separately below

		var rateLimiter *ratelimit.Limiter
		if redisStore != nil {
			rateLimiter = ratelimit.New(redisStore.Client())
			sessionMiddleware = auth.SessionMiddleware(nubeClient, redisStore.Client())
			apiKeyMiddleware = auth.APIKeyMiddleware(storeAPIKeys, redisStore.Client())
		} else {
			rateLimiter = ratelimit.New(nil)
			sessionMiddleware = auth.SessionMiddleware(nubeClient, nil)
			apiKeyMiddleware = auth.APIKeyMiddleware(storeAPIKeys, nil)
		}
		_ = rateLimiter // used in route group below

		accounts = handlers.NewAccountHandlers(storeUsers)
		userHandlers = handlers.NewUserHandlers(storeTemplates, storeAPIKeys, registry, nil)
		templateAccessHandler = handlers.NewTemplateAccessHandler(storeTemplates, storeTemplates.GetBySlug, storeUsageLogs.Append, registry)

		// Seed featured templates from the schema registry (idempotent — skips if already seeded)
		if count, seedErr := storeTemplates.CountFeatured(); seedErr != nil {
			log.Printf("⚠️  Featured template seed check failed: %v", seedErr)
		} else if count >= len(registry.Schemas) {
			log.Printf("✅ Featured templates already seeded (%d records)", count)
		} else {
			seeded := 0
			for name, s := range registry.Schemas {
				// Use the pre-stored raw JSON bytes to avoid re-marshaling Go structs
				// whose string fields may reference embed.FS read-only pages (SIGBUS risk).
				schemaJSON, ok := registry.SchemasRaw[name]
				if !ok {
					log.Printf("⚠️  Seed: no raw JSON for %s, skipping", name)
					continue
				}
				slug := s.Resource.Name
				if slug == "" {
					slug = name
				}
				_, cErr := storeTemplates.CreateFeatured(&store.Template{
					UserID:      store.SystemUserID,
					Name:        s.Title,
					Slug:        slug,
					Description: s.Resource.Description,
					Visibility:  "public",
					Type:        "custom",
					SchemaJSON:  string(schemaJSON),
					IsFeatured:  true,
				})
				if cErr != nil {
					log.Printf("⚠️  Seed: create %s: %v", slug, cErr)
					continue
				}
				seeded++
			}
			log.Printf("✅ Seeded %d featured templates", seeded)
		}
	} else {
		log.Printf("ℹ️  MESAHUB_URL not set — user/template features disabled")
	}

	// Initialize cache with configuration from environment
	cacheModeStr := getEnvString("CACHE_MODE", "off") // off, local, remote, or all
	cacheMode := cache.CacheMode(cacheModeStr)

	// If Redis failed to connect, force local-only mode
	if redisStore == nil && (cacheMode == cache.CacheModeRemote || cacheMode == cache.CacheModeAll) {
		log.Printf("⚠️  Redis unavailable, switching from '%s' to 'local' cache mode", cacheMode)
		cacheMode = cache.CacheModeLocal
	}

	// Validate cache mode
	validModes := map[string]bool{
		"off":    true,
		"local":  true,
		"remote": true,
		"all":    true,
	}
	if !validModes[cacheModeStr] {
		log.Printf("⚠️  Invalid CACHE_MODE '%s', defaulting to 'off'", cacheModeStr)
		cacheMode = cache.CacheModeOff
	}

	log.Printf("📦 Cache mode: %s", cacheMode)

	cacheConfig := cache.Config{
		ItemsPerResource:    getEnvInt("CACHE_ITEMS_PER_RESOURCE", 100),
		Seed:                getEnvInt64("CACHE_SEED", 42), // Fixed seed for reproducibility
		MaxItemsPerResource: getEnvInt("MAX_ITEMS_PER_RESOURCE", 1000),
		Mode:                cacheMode,
	}

	apiCache := cache.NewCache(registry, cacheConfig, redisStore)
	platform := detectPlatform()

	// Backend analytics is opt-in for standalone deployments.
	dataflareCollectURL := getEnvString("DATAFLARE_COLLECT_URL", "https://event.anately.app/e")
	dataflareProject := getEnvString("DATAFLARE_PROJECT", "api-mockly")
	dataflareHostname := getEnvString("DATAFLARE_HOSTNAME", "api.lemock.dev")
	dataflareBackendEnabled := getEnvBool("DATAFLARE_BACKEND_ENABLED", false)

	// Check if Redis already has data (only if Redis is available)
	resourceNames := registry.GetAllResourceNames()
	hasData := false
	if redisStore != nil {
		var err error
		hasData, err = redisStore.HasResources(resourceNames)
		if err != nil {
			log.Printf("⚠️  Failed to check Redis: %v", err)
			hasData = false
		}
	}

	if cacheMode != cache.CacheModeOff {
		if hasData {
			// Load from Redis
			log.Printf("✅ Redis has existing data, loading into memory...")
			if err := apiCache.LoadFromRedis(); err != nil {
				log.Fatalf("Failed to load from Redis: %v", err)
			}
		} else {
			// Generate and populate both Redis and in-memory
			log.Printf("📝 Redis is empty, generating and populating cache...")
			if err := apiCache.Warmup(); err != nil {
				log.Fatalf("Failed to warmup cache: %v", err)
			}
		}
	} else {
		log.Printf("📦 Cache mode is 'off', skipping warmup")
	}

	// Without MesaHub there are no accounts, so local mock writes stay open.
	var writeMiddleware []func(http.Handler) http.Handler
	if apiKeyMiddleware != nil {
		writeMiddleware = append(writeMiddleware, apiKeyMiddleware, auth.RequirePersonalKey)
	}
	// Runs after the key check so a replayed response never skips it.
	writeMiddleware = append(writeMiddleware, middleware.IdempotencyMiddleware(middleware.NewSimpleIdempotencyCache()))

	r := app.NewRouter(registry, apiCache, app.RouterOptions{
		Platform:        platform,
		WriteMiddleware: writeMiddleware,
		Middleware: []func(http.Handler) http.Handler{
			chimiddleware.Logger,
			middleware.NewBackendAnalyticsMiddleware(dataflareBackendEnabled, dataflareProject, dataflareCollectURL, dataflareHostname),
		},
	})

	// Admin routes for cache management
	r.Route("/admin", func(r chi.Router) {
		// Cache stats
		r.Get("/cache/stats", func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Content-Type", "application/json")
			json.NewEncoder(w).Encode(map[string]interface{}{
				"message": "Cache statistics",
				"cache":   apiCache.GetStats(),
			})
		})

		// Cache refresh
		r.Post("/cache/refresh", func(w http.ResponseWriter, r *http.Request) {
			log.Printf("🔄 Cache refresh requested")
			if err := apiCache.Refresh(); err != nil {
				w.Header().Set("Content-Type", "application/json")
				w.WriteHeader(500)
				json.NewEncoder(w).Encode(map[string]string{
					"error": err.Error(),
				})
				return
			}

			w.Header().Set("Content-Type", "application/json")
			json.NewEncoder(w).Encode(map[string]interface{}{
				"message": "Cache refreshed successfully",
				"cache":   apiCache.GetStats(),
			})
		})
	})

	log.Printf("📊 Admin routes:")
	log.Printf("   GET  /admin/cache/stats   - View cache statistics")
	log.Printf("   POST /admin/cache/refresh - Refresh cache")

	if accounts != nil {
		app.RegisterPlatformRoutes(r, accounts, userHandlers, templateAccessHandler, sessionMiddleware, apiKeyMiddleware)
	}

	// Start server
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("Server starting on port %s", port)
	if err := http.ListenAndServe(":"+port, r); err != nil {
		log.Fatal(err)
	}
}

// getEnvString reads a string from environment variable with default
func getEnvString(key string, defaultValue string) string {
	value := os.Getenv(key)
	if value == "" {
		return defaultValue
	}
	return value
}
func getEnvInt(key string, defaultValue int) int {
	value := os.Getenv(key)
	if value == "" {
		return defaultValue
	}
	intValue, err := strconv.Atoi(value)
	if err != nil {
		log.Printf("Warning: Invalid %s value '%s', using default %d", key, value, defaultValue)
		return defaultValue
	}
	return intValue
}

// getEnvInt64 reads an int64 from environment variable with default
func getEnvInt64(key string, defaultValue int64) int64 {
	value := os.Getenv(key)
	if value == "" {
		return defaultValue
	}
	intValue, err := strconv.ParseInt(value, 10, 64)
	if err != nil {
		log.Printf("Warning: Invalid %s value '%s', using default %d", key, value, defaultValue)
		return defaultValue
	}
	return intValue
}

// getEnvBool reads a boolean from environment variable with default
func getEnvBool(key string, defaultValue bool) bool {
	value := os.Getenv(key)
	if value == "" {
		return defaultValue
	}
	boolValue, err := strconv.ParseBool(value)
	if err != nil {
		log.Printf("Warning: Invalid %s value '%s', using default %t", key, value, defaultValue)
		return defaultValue
	}
	return boolValue
}

func detectPlatform() string {
	if platform := strings.TrimSpace(os.Getenv("PLATFORM")); platform != "" {
		return strings.ToLower(platform)
	}

	switch {
	case os.Getenv("FLY_APP_NAME") != "" || os.Getenv("FLY_REGION") != "":
		return "fly.io"
	case os.Getenv("RAILWAY_PROJECT_ID") != "" || os.Getenv("RAILWAY_SERVICE_ID") != "" || os.Getenv("RAILWAY_ENVIRONMENT") != "":
		return "railway.com"
	case os.Getenv("RENDER") != "":
		return "render.com"
	case os.Getenv("VERCEL") != "":
		return "vercel"
	case os.Getenv("K_SERVICE") != "" || os.Getenv("K_REVISION") != "":
		return "cloud-run"
	case os.Getenv("DYNO") != "":
		return "heroku"
	default:
		return "local"
	}
}
