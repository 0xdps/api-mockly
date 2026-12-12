package handlers

import (
	"context"
	"log"
	"net/http"

	"github.com/0xdps/api-mock/go/internal/auth"
	"github.com/0xdps/api-mock/go/internal/store"
)

// AccountStore persists accounts associated with validated NubeAuth identities.
type AccountStore interface {
	Sync(ctx context.Context, id, email, name string) (*store.User, error)
	Get(ctx context.Context, id string) (*store.User, error)
}

type AccountHandlers struct {
	accounts AccountStore
}

func NewAccountHandlers(accounts AccountStore) *AccountHandlers {
	return &AccountHandlers{accounts: accounts}
}

func (h *AccountHandlers) Sync(w http.ResponseWriter, r *http.Request) {
	identity := auth.GetNubeUser(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthenticated"})
		return
	}

	user, err := h.accounts.Sync(r.Context(), identity.ID, identity.Email, identity.Name)
	if err != nil {
		log.Printf("sync account: %v", err)
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to sync user"})
		return
	}
	w.Header().Set("Cache-Control", "no-store")
	respondJSON(w, http.StatusOK, map[string]any{"user": user})
}

func (h *AccountHandlers) Get(w http.ResponseWriter, r *http.Request) {
	identity := auth.GetNubeUser(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthenticated"})
		return
	}

	user, err := h.accounts.Get(r.Context(), identity.ID)
	if err != nil {
		log.Printf("read account: %v", err)
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to load user"})
		return
	}
	if user == nil {
		respondJSON(w, http.StatusNotFound, map[string]string{"error": "user not found"})
		return
	}

	w.Header().Set("Cache-Control", "no-store")
	respondJSON(w, http.StatusOK, user)
}
