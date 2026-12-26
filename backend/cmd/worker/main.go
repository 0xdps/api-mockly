//go:build js && wasm

package main

import (
	"log"
	"net/http"

	"github.com/0xdps/api-mock/go/internal/app"
	"github.com/0xdps/api-mock/go/internal/auth"
	"github.com/0xdps/api-mock/go/internal/cache"
	"github.com/0xdps/api-mock/go/internal/handlers"
	"github.com/0xdps/api-mock/go/internal/schema"
	"github.com/0xdps/api-mock/go/internal/store/d1"
	"github.com/syumai/workers-go"
	"github.com/syumai/workers-go/cloudflare"
	workerfetch "github.com/syumai/workers-go/cloudflare/fetch"
)

func main() {
	registry := schema.NewRegistry()
	if err := registry.LoadEmbeddedSchemas(); err != nil {
		workers.Serve(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
			log.Printf("load schemas: %v", err)
			http.Error(w, "Mock schema registry unavailable", http.StatusInternalServerError)
		}))
		return
	}

	generatedData := cache.NewCache(registry, cache.Config{Mode: cache.CacheModeOff}, nil)
	keys := d1.APIKeys{}
	keyAuth := auth.APIKeyMiddleware(keys, nil)
	router := app.NewRouter(registry, generatedData, app.RouterOptions{
		Platform:        "cloudflare-workers",
		WriteMiddleware: []func(http.Handler) http.Handler{keyAuth, auth.RequirePersonalKey},
	})

	accounts := handlers.NewAccountHandlers(d1.Accounts{})
	transport := workerfetch.NewClient(workerfetch.WithBinding(cloudflare.GetBinding("NUBE_HTTP")))
	nube := auth.NewNubeClientWithHTTPClient(
		cloudflare.Getenv("NUBE_GATEWAY_URL"),
		transport.HTTPClient(workerfetch.RedirectModeManual),
	)
	builtins := handlers.NewBuiltinTemplates(registry)
	templates := d1.Templates{}
	management := handlers.NewUserHandlers(templates, keys, registry, builtins)
	access := handlers.NewTemplateAccessHandler(templates, builtins.BySlug, nil, registry)
	app.RegisterPlatformRoutes(router, accounts, management, access,
		auth.SessionMiddleware(nube, nil), keyAuth)

	workers.Serve(router)
}
