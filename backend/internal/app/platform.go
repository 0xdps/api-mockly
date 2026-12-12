package app

import (
	"net/http"

	"github.com/0xdps/api-mock/go/internal/handlers"
	"github.com/go-chi/chi/v5"
)

// RegisterPlatformRoutes mounts account, template, and key routes on the shared router.
func RegisterPlatformRoutes(
	r chi.Router,
	accounts *handlers.AccountHandlers,
	management *handlers.UserHandlers,
	access *handlers.TemplateAccessHandler,
	session, apiKey func(http.Handler) http.Handler,
) {
	r.Group(func(r chi.Router) {
		r.Use(session)
		r.Post("/auth/sync", accounts.Sync)
		r.Get("/me", accounts.Get)

		r.Get("/me/templates", management.ListTemplates)
		r.Post("/me/templates", management.CreateTemplate)
		r.Get("/me/templates/{id}", management.GetTemplate)
		r.Put("/me/templates/{id}", management.UpdateTemplate)
		r.Delete("/me/templates/{id}", management.DeleteTemplate)

		r.Get("/me/api-keys", management.ListAPIKeys)
		r.Post("/me/api-keys", management.CreateAPIKey)
		r.Delete("/me/api-keys/{id}", management.RevokeAPIKey)
		r.Get("/me/access-key", management.GetAccessKeyInfo)
		r.Post("/me/access-key/regenerate", management.RegenerateAccessKey)
	})

	r.Get("/templates", management.ListPublicTemplates)
	r.Get("/templates/{id}", management.GetPublicTemplate)
	r.Get("/v1/{slug}", access.GetBySlugPublic)
	r.Group(func(r chi.Router) {
		r.Use(apiKey)
		r.Get("/t/{templateId}", access.GetTemplateData)
		r.Get("/t/{templateId}/meta", access.GetTemplateMeta)
	})
}
