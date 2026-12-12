package handlers

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"strconv"
	"strings"
	"unicode/utf8"

	"github.com/0xdps/api-mock/go/internal/auth"
	"github.com/0xdps/api-mock/go/internal/schema"
	"github.com/0xdps/api-mock/go/internal/store"
	"github.com/go-chi/chi/v5"
)

type TemplateStore interface {
	Create(context.Context, *store.Template) (*store.Template, error)
	ListByUser(context.Context, string) ([]store.Template, error)
	GetByID(context.Context, string) (*store.Template, error)
	Update(context.Context, string, string, map[string]any) (*store.Template, error)
	Delete(context.Context, string, string) error
	ListPublic(context.Context, int, int) ([]store.Template, error)
	CountPublic(context.Context) (int, error)
	GetPublicByID(context.Context, string) (*store.Template, error)
}

type KeyManagementStore interface {
	CreatePersonalKey(context.Context, string, string) (*store.APIKey, string, error)
	CreateAccessKey(context.Context, string) (*store.APIKey, string, error)
	ListByUser(context.Context, string) ([]store.APIKey, error)
	GetAccessKeyInfo(context.Context, string) (*store.APIKey, error)
	Revoke(context.Context, string, string) error
}

// UserHandlers implements template and API key management.
type UserHandlers struct {
	templates TemplateStore
	apikeys   KeyManagementStore
	registry  *schema.Registry
	builtins  *BuiltinTemplates
}

func NewUserHandlers(templates TemplateStore, apikeys KeyManagementStore, registry *schema.Registry, builtins *BuiltinTemplates) *UserHandlers {
	return &UserHandlers{templates: templates, apikeys: apikeys, registry: registry, builtins: builtins}
}

// ── Templates ─────────────────────────────────────────────────────────────────

// ListTemplates returns all templates owned by the authenticated user.
//
//	GET /me/templates
func (h *UserHandlers) ListTemplates(w http.ResponseWriter, r *http.Request) {
	nubeUser := auth.GetNubeUser(r.Context())
	tmpls, err := h.templates.ListByUser(r.Context(), nubeUser.ID)
	if err != nil {
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to list templates"})
		return
	}
	respondJSON(w, http.StatusOK, map[string]any{"templates": tmpls, "count": len(tmpls)})
}

// CreateTemplate creates a new template.
//
//	POST /me/templates
func (h *UserHandlers) CreateTemplate(w http.ResponseWriter, r *http.Request) {
	nubeUser := auth.GetNubeUser(r.Context())

	var body struct {
		Name        string `json:"name"`
		Slug        string `json:"slug"`
		Description string `json:"description"`
		Visibility  string `json:"visibility"`
		Type        string `json:"type"`
		BaseSchema  string `json:"base_schema"`
		SchemaJSON  string `json:"schema_json"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 512<<10)).Decode(&body); err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON body"})
		return
	}

	body.Name = strings.TrimSpace(body.Name)
	if body.Visibility == "" {
		body.Visibility = "private"
	}
	if body.Type == "" {
		body.Type = "custom"
	}
	if body.Type == "fork" {
		raw, ok := h.registry.SchemasRaw[body.BaseSchema]
		if !ok {
			respondJSON(w, http.StatusBadRequest, map[string]string{"error": "a valid base_schema is required for a fork"})
			return
		}
		if body.SchemaJSON == "" {
			body.SchemaJSON = string(raw)
		}
	} else if body.Type != "custom" || body.BaseSchema != "" {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid template type or base_schema"})
		return
	}
	if err := validateTemplateFields(map[string]any{
		"name": body.Name, "slug": body.Slug, "visibility": body.Visibility, "schema_json": body.SchemaJSON,
	}); err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}

	tmpl, err := h.templates.Create(r.Context(), &store.Template{
		UserID:      nubeUser.ID,
		Name:        body.Name,
		Slug:        body.Slug,
		Description: body.Description,
		Visibility:  body.Visibility,
		Type:        body.Type,
		BaseSchema:  body.BaseSchema,
		SchemaJSON:  body.SchemaJSON,
	})
	if err != nil {
		templateWriteError(w, err)
		return
	}

	respondJSON(w, http.StatusCreated, tmpl)
}

// GetTemplate returns a single template owned by the authenticated user.
//
//	GET /me/templates/{id}
func (h *UserHandlers) GetTemplate(w http.ResponseWriter, r *http.Request) {
	nubeUser := auth.GetNubeUser(r.Context())
	id := chi.URLParam(r, "id")

	tmpl, err := h.templates.GetByID(r.Context(), id)
	if err != nil {
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "lookup failed"})
		return
	}
	if tmpl == nil || tmpl.UserID != nubeUser.ID {
		respondJSON(w, http.StatusNotFound, map[string]string{"error": "template not found"})
		return
	}
	respondJSON(w, http.StatusOK, tmpl)
}

// UpdateTemplate partially updates a template.
//
//	PUT /me/templates/{id}
func (h *UserHandlers) UpdateTemplate(w http.ResponseWriter, r *http.Request) {
	nubeUser := auth.GetNubeUser(r.Context())
	id := chi.URLParam(r, "id")

	var patch map[string]any
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 512<<10)).Decode(&patch); err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON body"})
		return
	}

	if err := validateTemplateFields(patch); err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}

	updated, err := h.templates.Update(r.Context(), id, nubeUser.ID, patch)
	if err != nil {
		templateWriteError(w, err)
		return
	}

	if updated == nil {
		respondJSON(w, http.StatusNotFound, map[string]string{"error": "template not found"})
		return
	}
	respondJSON(w, http.StatusOK, updated)
}

// DeleteTemplate deletes a template owned by the authenticated user.
//
//	DELETE /me/templates/{id}
func (h *UserHandlers) DeleteTemplate(w http.ResponseWriter, r *http.Request) {
	nubeUser := auth.GetNubeUser(r.Context())
	id := chi.URLParam(r, "id")

	if err := h.templates.Delete(r.Context(), id, nubeUser.ID); err != nil {
		templateWriteError(w, err)
		return
	}

	respondJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

// ── API Keys ──────────────────────────────────────────────────────────────────

// ListAPIKeys returns all API keys for the authenticated user (hashes omitted).
//
//	GET /me/api-keys
func (h *UserHandlers) ListAPIKeys(w http.ResponseWriter, r *http.Request) {
	nubeUser := auth.GetNubeUser(r.Context())
	keys, err := h.apikeys.ListByUser(r.Context(), nubeUser.ID)
	if err != nil {
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to list keys"})
		return
	}
	respondJSON(w, http.StatusOK, map[string]any{"keys": keys, "count": len(keys)})
}

// CreateAPIKey generates a new personal API key.
//
//	POST /me/api-keys
func (h *UserHandlers) CreateAPIKey(w http.ResponseWriter, r *http.Request) {
	nubeUser := auth.GetNubeUser(r.Context())

	var body struct {
		Name string `json:"name"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4096)).Decode(&body); err != nil || !validName(body.Name) {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "name must be 1–120 characters"})
		return
	}

	key, rawKey, err := h.apikeys.CreatePersonalKey(r.Context(), nubeUser.ID, strings.TrimSpace(body.Name))
	if err != nil {
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to create key"})
		return
	}

	respondJSON(w, http.StatusCreated, map[string]any{
		"key":     key,
		"raw_key": rawKey, // shown once only
	})
}

// RevokeAPIKey revokes a personal API key.
//
//	DELETE /me/api-keys/{id}
func (h *UserHandlers) RevokeAPIKey(w http.ResponseWriter, r *http.Request) {
	nubeUser := auth.GetNubeUser(r.Context())
	id := chi.URLParam(r, "id")

	if err := h.apikeys.Revoke(r.Context(), id, nubeUser.ID); err != nil {
		if errors.Is(err, store.ErrNotFound) {
			respondJSON(w, http.StatusNotFound, map[string]string{"error": "active key not found"})
		} else {
			log.Printf("revoke key: %v", err)
			respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to revoke key"})
		}
		return
	}
	respondJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

// GetAccessKeyInfo returns the current user access key metadata (no raw key).
//
//	GET /me/access-key
func (h *UserHandlers) GetAccessKeyInfo(w http.ResponseWriter, r *http.Request) {
	nubeUser := auth.GetNubeUser(r.Context())

	k, err := h.apikeys.GetAccessKeyInfo(r.Context(), nubeUser.ID)
	if err != nil {
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "lookup failed"})
		return
	}
	if k == nil {
		respondJSON(w, http.StatusNotFound, map[string]string{"error": "no active access key"})
		return
	}
	respondJSON(w, http.StatusOK, k)
}

// RegenerateAccessKey revokes the current access key and issues a new one.
//
//	POST /me/access-key/regenerate
func (h *UserHandlers) RegenerateAccessKey(w http.ResponseWriter, r *http.Request) {
	nubeUser := auth.GetNubeUser(r.Context())

	key, rawKey, err := h.apikeys.CreateAccessKey(r.Context(), nubeUser.ID)
	if err != nil {
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to regenerate key"})
		return
	}

	respondJSON(w, http.StatusCreated, map[string]any{
		"key":     key,
		"raw_key": rawKey, // shown once only
	})
}

// ── Public template discovery ─────────────────────────────────────────────────

// ListPublicTemplates returns paginated public templates from all users.
//
//	GET /templates
func (h *UserHandlers) ListPublicTemplates(w http.ResponseWriter, r *http.Request) {
	limit, offset := parseLimitOffset(r, 20, 100)

	builtins := h.builtins.page(limit, offset)
	tmpls := builtins
	if remaining := limit - len(builtins); remaining > 0 {
		saved, err := h.templates.ListPublic(r.Context(), remaining, max(0, offset-h.builtins.count()))
		if err != nil {
			respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to list templates"})
			return
		}
		tmpls = append(tmpls, saved...)
	}
	total, err := h.templates.CountPublic(r.Context())
	if err != nil {
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to count templates"})
		return
	}
	respondJSON(w, http.StatusOK, map[string]any{
		"templates": tmpls, "limit": limit, "offset": offset, "total": total + h.builtins.count(),
	})
}

// GetPublicTemplate returns a single public template's metadata (no auth required).
//
//	GET /templates/{id}
func (h *UserHandlers) GetPublicTemplate(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	if id == "" {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "missing id"})
		return
	}
	if tmpl := h.builtins.byID(id); tmpl != nil {
		respondJSON(w, http.StatusOK, map[string]any{"template": tmpl})
		return
	}
	tmpl, err := h.templates.GetPublicByID(r.Context(), id)
	if err != nil {
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "lookup failed"})
		return
	}
	if tmpl == nil {
		respondJSON(w, http.StatusNotFound, map[string]string{"error": "template not found"})
		return
	}
	respondJSON(w, http.StatusOK, map[string]any{"template": tmpl})
}

// ── helpers ───────────────────────────────────────────────────────────────────

func parseLimitOffset(r *http.Request, defaultLimit, maxLimit int) (int, int) {
	limit := defaultLimit
	offset := 0
	if v := r.URL.Query().Get("limit"); v != "" {
		if n := parseInt(v); n > 0 {
			limit = n
		}
	}
	if limit > maxLimit {
		limit = maxLimit
	}
	if v := r.URL.Query().Get("offset"); v != "" {
		if n := parseInt(v); n >= 0 {
			offset = n
		}
	}
	return limit, offset
}

func parseInt(s string) int {
	n, err := strconv.Atoi(s)
	if err != nil || n < 0 {
		return 0
	}
	return n
}

func validName(name string) bool {
	n := utf8.RuneCountInString(strings.TrimSpace(name))
	return n >= 1 && n <= 120
}

func validateTemplateFields(fields map[string]any) error {
	if len(fields) == 0 {
		return errors.New("at least one template field is required")
	}
	for field, value := range fields {
		text, ok := value.(string)
		if !ok {
			return errors.New("template fields must be strings")
		}
		switch field {
		case "name":
			if !validName(text) {
				return errors.New("name must be 1–120 characters")
			}
			fields[field] = strings.TrimSpace(text)
		case "slug":
			if err := store.ValidateSlug(text); err != nil {
				return err
			}
		case "description":
		case "visibility":
			if text != "private" && text != "public" {
				return errors.New("visibility must be public or private")
			}
		case "schema_json":
			var parsed schema.Schema
			if len(text) > 64<<10 || json.Unmarshal([]byte(text), &parsed) != nil ||
				parsed.Type != "object" || len(parsed.Properties) == 0 {
				return errors.New("schema_json must be an object schema with properties and at most 64 KiB")
			}
		default:
			return errors.New("unknown template field")
		}
	}
	return nil
}

func templateWriteError(w http.ResponseWriter, err error) {
	switch {
	case errors.Is(err, store.ErrTemplateLimit):
		respondJSON(w, http.StatusForbidden, map[string]any{"error": err.Error(), "limit": store.FreeTierMaxTemplates})
	case errors.Is(err, store.ErrTemplateSlug):
		respondJSON(w, http.StatusConflict, map[string]string{"error": err.Error()})
	case errors.Is(err, store.ErrNotFound):
		respondJSON(w, http.StatusNotFound, map[string]string{"error": "template not found"})
	default:
		log.Printf("write template: %v", err)
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to save template"})
	}
}
