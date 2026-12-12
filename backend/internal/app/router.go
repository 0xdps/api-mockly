package app

import (
	"encoding/json"
	"net/http"
	"strconv"
	"strings"

	"github.com/0xdps/api-mock/go/internal/cache"
	"github.com/0xdps/api-mock/go/internal/handlers"
	"github.com/0xdps/api-mock/go/internal/middleware"
	"github.com/0xdps/api-mock/go/internal/schema"
	"github.com/0xdps/api-mock/go/internal/static"
	"github.com/go-chi/chi/v5"
	chimiddleware "github.com/go-chi/chi/v5/middleware"
)

type RouterOptions struct {
	Platform        string
	AllowMockWrites bool
	Middleware      []func(http.Handler) http.Handler
}

// NewRouter registers the built-in mock resources and common HTTP middleware.
func NewRouter(registry *schema.Registry, apiCache *cache.Cache, options RouterOptions) *chi.Mux {
	resourceNames := registry.GetAllResourceNames()
	r := chi.NewRouter()

	if !options.AllowMockWrites {
		r.MethodNotAllowed(func(w http.ResponseWriter, req *http.Request) {
			// Chi's default 405 has no body, which the Wasm adapter cannot
			// stream reliably. Preserve the allowed methods in the response.
			for _, method := range []string{
				http.MethodGet, http.MethodHead, http.MethodPost, http.MethodPut,
				http.MethodPatch, http.MethodDelete, http.MethodOptions,
			} {
				if r.Match(chi.NewRouteContext(), method, req.URL.Path) {
					w.Header().Add("Allow", method)
				}
			}
			http.Error(w, http.StatusText(http.StatusMethodNotAllowed), http.StatusMethodNotAllowed)
		})
	}

	// Core middleware
	r.Use(chimiddleware.Recoverer)
	r.Use(middleware.SetupCORS().Handler)
	for _, use := range options.Middleware {
		r.Use(use)
	}

	// Global parameter middleware
	r.Use(middleware.RequestIDMiddleware)
	r.Use(middleware.TenantMiddleware)
	r.Use(middleware.RBACMiddleware)
	r.Use(middleware.DelayMiddleware)
	r.Use(middleware.FlakyMiddleware)
	r.Use(middleware.CacheBypassMiddleware)
	r.Use(middleware.FieldFilterMiddleware)

	// Query parameter middleware (pagination, sorting, search)
	r.Use(middleware.PaginationMiddleware)
	r.Use(middleware.SortingMiddleware)
	r.Use(middleware.SearchMiddleware)

	// Health check
	r.Get("/", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		groups := registry.GetAllGroups()
		response := map[string]any{
			"message":   "LeMock API",
			"version":   "1.0.0",
			"docs":      "https://www.lemock.dev/docs",
			"resources": resourceNames,
			"groups":    groups,
			"platform":  options.Platform,
		}
		json.NewEncoder(w).Encode(response)
	})

	// Favicon routes (serve embedded assets)
	r.Get("/favicon.png", static.ServeIconPNG)
	r.Get("/favicon.svg", func(w http.ResponseWriter, req *http.Request) {
		http.Redirect(w, req, "/favicon.png", http.StatusTemporaryRedirect)
	})
	r.Get("/favicon.ico", static.ServeIconICO)

	// Dynamic handler with cache
	dynamicHandler := handlers.NewDynamicHandler(registry, apiCache)

	// Utility handlers for testing
	utilityHandler := handlers.NewUtilityHandlers()

	// Testing utility routes - at root level
	// Echo endpoint (all HTTP methods)
	r.HandleFunc("/echo", utilityHandler.Echo)

	// Delay endpoint
	r.Get("/delay/{ms}", utilityHandler.Delay)

	// Status code endpoint
	r.Get("/status/{code}", utilityHandler.Status)

	// Group routes (must come before dynamic resource routes to avoid conflicts)
	groups := registry.GetAllGroups()
	groupNames := make([]string, 0, len(groups))
	for groupName := range groups {
		groupNames = append(groupNames, groupName)
	}

	// Register group-specific routes first (more specific paths)
	for _, groupName := range groupNames {
		// Capture groupName in closure for handlers
		gn := groupName // Capture for closure

		// Group info endpoint: /{group} - returns metadata only
		r.Get("/"+gn, func(w http.ResponseWriter, req *http.Request) {
			resourceNames := registry.GetResourceNamesByGroup(gn)
			w.Header().Set("Content-Type", "application/json")
			json.NewEncoder(w).Encode(map[string]interface{}{
				"group":     gn,
				"resources": resourceNames,
				"count":     len(resourceNames),
			})
		})

		// Group resource endpoints: /{group}/{resource}
		r.Get("/"+gn+"/{resource}", func(w http.ResponseWriter, req *http.Request) {
			resourceName := chi.URLParam(req, "resource")

			// Verify the resource belongs to this group
			groupResources := registry.GetResourceNamesByGroup(gn)
			found := false
			for _, res := range groupResources {
				if res == resourceName {
					found = true
					break
				}
			}

			if !found {
				w.Header().Set("Content-Type", "application/json")
				w.WriteHeader(404)
				json.NewEncoder(w).Encode(map[string]string{
					"error": "Resource not found in this group",
				})
				return
			}

			// Get count parameter
			countStr := req.URL.Query().Get("count")
			count := 10
			if countStr != "" {
				if c, err := strconv.Atoi(countStr); err == nil && c > 0 {
					count = c
					if count > 100 {
						count = 100
					}
				}
			}

			// Generate data using the schema
			data, err := registry.GenerateData(resourceName, count)
			if err != nil {
				w.Header().Set("Content-Type", "application/json")
				w.WriteHeader(500)
				json.NewEncoder(w).Encode(map[string]string{
					"error": err.Error(),
				})
				return
			}

			w.Header().Set("Content-Type", "application/json")
			json.NewEncoder(w).Encode(data)
		})

		r.Get("/"+gn+"/{resource}/{id}", func(w http.ResponseWriter, req *http.Request) {
			resourceName := chi.URLParam(req, "resource")
			id := chi.URLParam(req, "id")

			// Verify the resource belongs to this group
			groupResources := registry.GetResourceNamesByGroup(gn)
			found := false
			for _, res := range groupResources {
				if res == resourceName {
					found = true
					break
				}
			}

			if !found {
				w.Header().Set("Content-Type", "application/json")
				w.WriteHeader(404)
				json.NewEncoder(w).Encode(map[string]string{
					"error": "Resource not found in this group",
				})
				return
			}

			// Generate a single item
			data, err := registry.GenerateData(resourceName, 1)
			if err != nil {
				w.Header().Set("Content-Type", "application/json")
				w.WriteHeader(500)
				json.NewEncoder(w).Encode(map[string]string{
					"error": err.Error(),
				})
				return
			}

			if len(data) == 0 {
				w.Header().Set("Content-Type", "application/json")
				w.WriteHeader(404)
				json.NewEncoder(w).Encode(map[string]string{
					"error": "Resource not found",
				})
				return
			}

			// Set the ID to the requested ID
			item := data[0]
			if idNum, err := strconv.Atoi(id); err == nil {
				item["id"] = idNum
			} else {
				item["id"] = id
			}

			w.Header().Set("Content-Type", "application/json")
			json.NewEncoder(w).Encode(item)
		})

	}

	// API routes - automatically generated from schemas with custom paths
	r.Route("/", func(r chi.Router) {
		// Sort resources: nested routes (with :params) first, then regular routes
		// This prevents router conflicts
		nestedResources := []string{}
		regularResources := []string{}

		// Create a map of group names for quick lookup
		groupNameMap := make(map[string]bool)
		for groupName := range groups {
			groupNameMap[groupName] = true
		}

		for _, name := range resourceNames {
			// Skip resources that conflict with group names
			// These are accessible via /{group}/{resource} instead
			routePath := registry.GetRoutePath(name)
			if groupNameMap[strings.TrimPrefix(routePath, "/")] {
				continue
			}

			if strings.Contains(routePath, ":") {
				nestedResources = append(nestedResources, name)
			} else {
				regularResources = append(regularResources, name)
			}
		}

		// Register nested routes first (more specific paths)
		for _, resourceName := range nestedResources {
			routePath := registry.GetRoutePath(resourceName)

			// For nested routes, register without adding /:id suffix
			r.Get(routePath, dynamicHandler.GetCollection(resourceName))
			if options.AllowMockWrites {
				r.Post(routePath, dynamicHandler.PostCollection(resourceName))
			}
			r.Get(routePath+"/meta", dynamicHandler.GetResourceMetadata(resourceName))

			// Register aliases
			for _, alias := range registry.GetRouteAliases(resourceName) {
				r.Get(alias, dynamicHandler.GetCollection(resourceName))
				if options.AllowMockWrites {
					r.Post(alias, dynamicHandler.PostCollection(resourceName))
				}
				r.Get(alias+"/meta", dynamicHandler.GetResourceMetadata(resourceName))
			}
		}

		// Then register regular routes (less specific)
		for _, resourceName := range regularResources {
			routePath := registry.GetRoutePath(resourceName)

			// Standard routes with /:id
			r.Get(routePath, dynamicHandler.GetCollection(resourceName))
			if options.AllowMockWrites {
				r.Post(routePath, dynamicHandler.PostCollection(resourceName))
			}
			r.Get(routePath+"/{id}", dynamicHandler.GetSingle(resourceName))
			if options.AllowMockWrites {
				r.Put(routePath+"/{id}", dynamicHandler.PutSingle(resourceName))
			}
			if options.AllowMockWrites {
				r.Delete(routePath+"/{id}", dynamicHandler.DeleteSingle(resourceName))
			}
			r.Get(routePath+"/meta", dynamicHandler.GetResourceMetadata(resourceName))

			// Register aliases
			for _, alias := range registry.GetRouteAliases(resourceName) {
				r.Get(alias, dynamicHandler.GetCollection(resourceName))
				if options.AllowMockWrites {
					r.Post(alias, dynamicHandler.PostCollection(resourceName))
				}
				r.Get(alias+"/{id}", dynamicHandler.GetSingle(resourceName))
				if options.AllowMockWrites {
					r.Put(alias+"/{id}", dynamicHandler.PutSingle(resourceName))
				}
				if options.AllowMockWrites {
					r.Delete(alias+"/{id}", dynamicHandler.DeleteSingle(resourceName))
				}
				r.Get(alias+"/meta", dynamicHandler.GetResourceMetadata(resourceName))
			}
		}
	})
	return r
}
