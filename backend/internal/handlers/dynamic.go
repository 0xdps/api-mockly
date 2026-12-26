package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
	"slices"
	"strconv"
	"time"

	"github.com/0xdps/api-mock/go/internal/cache"
	"github.com/0xdps/api-mock/go/internal/filters"
	"github.com/0xdps/api-mock/go/internal/middleware"
	"github.com/0xdps/api-mock/go/internal/schema"
	"github.com/go-chi/chi/v5"
)

// DynamicHandler handles requests for schema-driven resources
type DynamicHandler struct {
	registry *schema.Registry
	cache    *cache.Cache
}

// NewDynamicHandler creates a new dynamic handler
func NewDynamicHandler(registry *schema.Registry, c *cache.Cache) *DynamicHandler {
	return &DynamicHandler{
		registry: registry,
		cache:    c,
	}
}

// GetCollection returns a collection of items for a resource
func (h *DynamicHandler) GetCollection(resourceName string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		ctx := r.Context()

		// Get pagination params (defaults: page=1, limit=10)
		pagination, hasPagination := middleware.GetPagination(ctx)
		count := 10
		if hasPagination {
			count = pagination.Limit
		} else {
			count = getCountParam(r, 10)
		}

		// Get sorting params
		sorting, _ := middleware.GetSorting(ctx)

		// Get search params
		search, _ := middleware.GetSearch(ctx)

		// Parse filters from query parameters
		filterList := filters.ParseFilters(r.URL.Query())

		data, err := h.records(w, r, resourceName)
		if err != nil {
			respondJSON(w, http.StatusInternalServerError, map[string]string{
				"error": err.Error(),
			})
			return
		}

		// Apply search if present
		if search != nil && search.Query != "" {
			data = middleware.ApplySearch(data, search)
		}

		// Apply filters if present
		if len(filterList) > 0 {
			data = filters.ApplyFilters(data, filterList)
		}

		// Apply sorting if present
		if sorting != nil && sorting.Field != "" {
			data = middleware.ApplySorting(data, sorting)
		}

		// Store total after filtering for pagination
		total := len(data)

		// Apply field filtering if present
		if fields, ok := middleware.GetFields(ctx); ok {
			data = middleware.FilterFieldsSlice(data, fields)
		}

		// Apply pagination if present
		if hasPagination {
			data = middleware.ApplyPagination(data, pagination)

			// Return paginated response with metadata
			response := middleware.NewPaginatedResponse(data, pagination, total)
			respondJSON(w, http.StatusOK, response)
			return
		}

		// Return simple response if no pagination (limit to requested count)
		if len(data) > count {
			data = data[:count]
		}
		respondJSON(w, http.StatusOK, data)
	}
}

// GetSingle returns a single item for a resource
func (h *DynamicHandler) GetSingle(resourceName string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		item, err := h.record(w, r, resourceName, chi.URLParam(r, "id"))
		if err != nil {
			respondJSON(w, http.StatusInternalServerError, map[string]string{
				"error": err.Error(),
			})
			return
		}
		if fields, ok := middleware.GetFields(r.Context()); ok {
			item = middleware.FilterFields(item, fields)
		}
		respondJSON(w, http.StatusOK, item)
	}
}

// genOptions reads which dataset a request asks for.
func genOptions(r *http.Request) schema.GenOptions {
	tenant, _ := middleware.GetTenantID(r.Context())
	return schema.GenOptions{
		Tenant: tenant,
		Locale: r.URL.Query().Get("locale"),
		Fresh:  middleware.ShouldSkipCache(r.Context()) || shouldSkipCache(r),
	}
}

// records returns every record of a resource and sets X-Cache. The cache only
// holds the default dataset, so any other one is generated.
func (h *DynamicHandler) records(w http.ResponseWriter, r *http.Request, resourceName string) ([]map[string]interface{}, error) {
	opts := genOptions(r)
	if opts != (schema.GenOptions{}) {
		w.Header().Set("X-Cache", "BYPASS")
	} else if data, found := h.cache.Get(resourceName, maxCachedRecords); found {
		w.Header().Set("X-Cache", "HIT")
		return data, nil
	} else {
		w.Header().Set("X-Cache", "MISS")
	}
	return h.registry.GenerateDataWith(resourceName, datasetSize, opts)
}

// record returns one record of a resource and sets X-Cache, like records does.
func (h *DynamicHandler) record(w http.ResponseWriter, r *http.Request, resourceName, id string) (map[string]interface{}, error) {
	opts := genOptions(r)
	if opts != (schema.GenOptions{}) {
		w.Header().Set("X-Cache", "BYPASS")
	} else if item, found := h.cache.GetByID(resourceName, id); found {
		w.Header().Set("X-Cache", "HIT")
		return item, nil
	} else {
		w.Header().Set("X-Cache", "MISS")
	}
	return h.registry.GenerateByID(resourceName, id, opts)
}

// GetResourceMetadata returns metadata about a resource
func (h *DynamicHandler) GetResourceMetadata(resourceName string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		// Try to get from cache first
		meta, found := h.cache.GetMeta(resourceName)
		if found {
			// Set cache headers for 1 hour
			w.Header().Set("Cache-Control", "public, max-age=3600")
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(http.StatusOK)
			json.NewEncoder(w).Encode(meta)
			return
		}

		// Fallback: generate on the fly if not in cache (shouldn't happen after warmup)
		schema, ok := h.registry.GetSchema(resourceName)
		if !ok {
			respondJSON(w, http.StatusNotFound, map[string]string{
				"error": "Resource not found",
			})
			return
		}

		// Use root-level description if available, otherwise fall back to x-resource description
		description := schema.Description
		if description == "" {
			description = schema.Resource.Description
		}

		// Return full schema with metadata
		metaResponse := map[string]interface{}{
			"$schema":        schema.SchemaURI,
			"title":          schema.Title,
			"type":           schema.Type,
			"description":    description,
			"name":           schema.Resource.Name,
			"singular":       schema.Resource.Singular,
			"group":          schema.Resource.Group,
			"properties":     schema.Properties,
			"required":       schema.Required,
			"property_count": len(schema.Properties),
		}

		// Set cache headers for 1 hour
		w.Header().Set("Cache-Control", "public, max-age=3600")
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		json.NewEncoder(w).Encode(metaResponse)
	}
}

// GetGroupInfo returns metadata about a group (no data)
func (h *DynamicHandler) GetGroupInfo() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		groupName := chi.URLParam(r, "group")

		resourceNames := h.registry.GetResourceNamesByGroup(groupName)
		if len(resourceNames) == 0 {
			respondJSON(w, http.StatusNotFound, map[string]string{
				"error": "Group not found",
			})
			return
		}

		respondJSON(w, http.StatusOK, map[string]interface{}{
			"group":     groupName,
			"resources": resourceNames,
			"count":     len(resourceNames),
		})
	}
}

// GetGroupResourceCollection returns collection data for a resource within a group
func (h *DynamicHandler) GetGroupResourceCollection(groupName string) http.HandlerFunc {
	return h.inGroup(groupName, func(w http.ResponseWriter, r *http.Request, resourceName string) {
		data, err := h.records(w, r, resourceName)
		if err != nil {
			respondJSON(w, http.StatusInternalServerError, map[string]string{
				"error": err.Error(),
			})
			return
		}
		respondJSON(w, http.StatusOK, data[:min(getCountParam(r, 10), len(data))])
	})
}

// GetGroupResourceSingle returns a single item for a resource within a group
func (h *DynamicHandler) GetGroupResourceSingle(groupName string) http.HandlerFunc {
	return h.inGroup(groupName, func(w http.ResponseWriter, r *http.Request, resourceName string) {
		h.GetSingle(resourceName)(w, r)
	})
}

// inGroup answers 404 unless the {resource} in the URL belongs to the group.
func (h *DynamicHandler) inGroup(groupName string, next func(http.ResponseWriter, *http.Request, string)) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		resourceName := chi.URLParam(r, "resource")
		if !slices.Contains(h.registry.GetResourceNamesByGroup(groupName), resourceName) {
			respondJSON(w, http.StatusNotFound, map[string]string{
				"error": "Resource not found in this group",
			})
			return
		}
		next(w, r, resourceName)
	}
}

// PostCollection creates a new item in a resource collection
func (h *DynamicHandler) PostCollection(resourceName string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var newItem map[string]interface{}
		if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, maxWriteBody)).Decode(&newItem); err != nil || newItem == nil {
			respondJSON(w, http.StatusBadRequest, map[string]string{
				"error": "Invalid request body",
			})
			return
		}

		// Reject if user tries to provide an ID (IDs are auto-generated)
		if _, hasID := newItem["id"]; hasID {
			respondJSON(w, http.StatusBadRequest, map[string]string{
				"error": "Cannot specify 'id' field in POST request. IDs are auto-generated.",
			})
			return
		}

		// Validate against schema (skip 'id' field as it will be auto-generated)
		schema, ok := h.registry.GetSchema(resourceName)
		if ok && schema != nil {
			if err := schema.ValidateItem(newItem, "id"); err != nil {
				respondJSON(w, http.StatusBadRequest, map[string]string{
					"error": fmt.Sprintf("Validation failed: %s", err.Error()),
				})
				return
			}
		}

		// Auto-generate ID
		newItem["id"] = int(time.Now().UnixNano() / 1000000) // milliseconds

		// Add item to cache (includes constraint validation)
		if err := h.cache.AddItem(resourceName, newItem); err != nil {
			respondJSON(w, http.StatusBadRequest, map[string]string{
				"error": err.Error(),
			})
			return
		}

		respondJSON(w, http.StatusCreated, newItem)
	}
}

// PutSingle updates an item in a resource
func (h *DynamicHandler) PutSingle(resourceName string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id := chi.URLParam(r, "id")

		var updates map[string]interface{}
		if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, maxWriteBody)).Decode(&updates); err != nil {
			respondJSON(w, http.StatusBadRequest, map[string]string{
				"error": "Invalid request body",
			})
			return
		}
		delete(updates, "id") // the ID in the path wins

		// Check if updates is nil or empty (e.g., body was "null" or {})
		if len(updates) == 0 {
			respondJSON(w, http.StatusBadRequest, map[string]string{
				"error": "Request body must contain fields to update",
			})
			return
		}

		item, found := h.cache.GetByID(resourceName, id)
		if !found && !h.cache.Enabled() {
			// Nothing is stored, so every ID resolves to its generated record.
			var err error
			item, err = h.registry.GenerateByID(resourceName, id, genOptions(r))
			found = err == nil
		}
		if !found {
			respondJSON(w, http.StatusNotFound, map[string]string{
				"error": "Item not found",
			})
			return
		}

		// Validate only the caller's fields: generated items don't always satisfy
		// their own schema, and the existing item supplies the required fields.
		schema, ok := h.registry.GetSchema(resourceName)
		if ok && schema != nil {
			if err := schema.ValidateItem(updates, schema.Required...); err != nil {
				respondJSON(w, http.StatusBadRequest, map[string]string{
					"error": fmt.Sprintf("Validation failed: %s", err.Error()),
				})
				return
			}
		}

		// Update item in cache
		if err := h.cache.UpdateItemByID(resourceName, id, updates); err != nil {
			respondJSON(w, http.StatusNotFound, map[string]string{
				"error": err.Error(),
			})
			return
		}

		for k, v := range updates {
			item[k] = v
		}
		respondJSON(w, http.StatusOK, item)
	}
}

// DeleteSingle deletes an item from a resource
func (h *DynamicHandler) DeleteSingle(resourceName string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id := chi.URLParam(r, "id")

		// Delete item from cache (includes constraint validation)
		if err := h.cache.DeleteItemByID(resourceName, id); err != nil {
			// Check if error is "item not found"
			if err.Error() == "item not found" {
				respondJSON(w, http.StatusNotFound, map[string]string{
					"error": err.Error(),
				})
				return
			}
			respondJSON(w, http.StatusBadRequest, map[string]string{
				"error": err.Error(),
			})
			return
		}

		w.WriteHeader(http.StatusNoContent)
	}
}

const (
	datasetSize      = 100  // records in every generated collection, with IDs 1 to 100
	maxCachedRecords = 1000 // a cached collection can grow past datasetSize through POST
	maxWriteBody     = 256 << 10
)

// getCountParam extracts and validates count parameter
func getCountParam(r *http.Request, defaultCount int) int {
	countStr := r.URL.Query().Get("count")
	if countStr == "" {
		return defaultCount
	}

	count, err := strconv.Atoi(countStr)
	if err != nil || count <= 0 {
		return defaultCount
	}

	// Cap at 100
	if count > 100 {
		return 100
	}

	return count
}

// shouldSkipCache checks if the request asks for fresh random data. Cache-Control
// does not count: browsers send it on reloads and with dev tools open.
func shouldSkipCache(r *http.Request) bool {
	// Check query parameter: ?nocache=true or ?fresh=true
	if r.URL.Query().Get("nocache") == "true" || r.URL.Query().Get("fresh") == "true" {
		return true
	}

	return r.Header.Get("X-No-Cache") == "true"
}

// respondJSON writes JSON response
func respondJSON(w http.ResponseWriter, status int, data interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(data)
}
