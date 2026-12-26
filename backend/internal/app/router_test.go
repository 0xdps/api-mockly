package app

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"reflect"
	"strings"
	"testing"

	"github.com/0xdps/api-mock/go/internal/cache"
	"github.com/0xdps/api-mock/go/internal/handlers"
	"github.com/0xdps/api-mock/go/internal/schema"
)

type page struct {
	Data       []map[string]any
	Pagination struct{ Total int }
}

// newTestRouter builds a router like a freshly started server does. The Worker
// runs in CacheModeOff.
func newTestRouter(t *testing.T, config cache.Config) (http.Handler, *schema.Registry) {
	t.Helper()
	registry := schema.NewRegistry()
	if err := registry.LoadEmbeddedSchemas(); err != nil {
		t.Fatal(err)
	}
	apiCache := cache.NewCache(registry, config, nil)
	if err := apiCache.Warmup(); err != nil {
		t.Fatal(err)
	}
	router := NewRouter(registry, apiCache, RouterOptions{})
	builtins := handlers.NewBuiltinTemplates(registry)
	router.Get("/v1/{slug}", handlers.NewTemplateAccessHandler(nil, builtins.BySlug, nil, registry).GetBySlugPublic)
	return router, registry
}

// get decodes a response into a T and returns its X-Cache header. Headers are
// given as name, value pairs.
func get[T any](t *testing.T, router http.Handler, path string, headers ...string) (T, string) {
	t.Helper()
	req := httptest.NewRequest(http.MethodGet, path, nil)
	for i := 0; i < len(headers); i += 2 {
		req.Header.Set(headers[i], headers[i+1])
	}
	w := httptest.NewRecorder()
	router.ServeHTTP(w, req)
	var body T
	if err := json.Unmarshal(w.Body.Bytes(), &body); err != nil || w.Code != http.StatusOK {
		t.Fatalf("GET %s: status %d, %v, body %.200s", path, w.Code, err, w.Body)
	}
	return body, w.Header().Get("X-Cache")
}

var off = cache.Config{Mode: cache.CacheModeOff}

func TestEveryResourceIsRepeatable(t *testing.T) {
	router, registry := newTestRouter(t, off)
	restarted, _ := newTestRouter(t, off)

	for _, name := range registry.GetAllResourceNames() {
		// /v1 is used because a few resources share their path with a group.
		all, _ := get[page](t, router, "/v1/"+name+"?limit=100")
		again, _ := get[page](t, restarted, "/v1/"+name+"?limit=100")
		if !reflect.DeepEqual(all, again) {
			t.Errorf("%s: data changed between calls", name)
		}
		if len(all.Data) != 100 {
			t.Fatalf("%s: got %d records, want 100", name, len(all.Data))
		}
		for i, record := range all.Data {
			if record["id"] != float64(i+1) {
				t.Fatalf("%s: record %d has id %v", name, i, record["id"])
			}
		}

		group := registry.Schemas[name].Resource.Group
		inGroup, _ := get[[]map[string]any](t, router, fmt.Sprintf("/%s/%s?count=100", group, name))
		if !reflect.DeepEqual(inGroup, all.Data) {
			t.Errorf("%s: /%s/%s differs from /v1/%s", name, group, name, name)
		}
		for _, id := range []int{1, 57, 100} {
			one, _ := get[map[string]any](t, router, fmt.Sprintf("/%s/%s/%d", group, name, id))
			if !reflect.DeepEqual(one, all.Data[id-1]) {
				t.Errorf("%s: record %d differs from the collection:\n%v\n%v", name, id, one, all.Data[id-1])
			}
		}
	}
}

func TestPagesAndTotalsAgree(t *testing.T) {
	router, _ := newTestRouter(t, off)
	for _, path := range []string{"/users", "/v1/users"} {
		all, _ := get[page](t, router, path+"?limit=100")
		var joined []map[string]any
		for n := 1; n <= 15; n++ { // pages 11 to 15 are past the end
			p, _ := get[page](t, router, fmt.Sprintf("%s?limit=10&page=%d", path, n))
			if p.Pagination.Total != 100 {
				t.Errorf("%s page %d: total %d, want 100", path, n, p.Pagination.Total)
			}
			joined = append(joined, p.Data...)
		}
		if !reflect.DeepEqual(joined, all.Data) {
			t.Errorf("%s: pages of 10 do not add up to the full collection", path)
		}
		first, _ := get[page](t, router, path+"?limit=1")
		if first.Pagination.Total != 100 || !reflect.DeepEqual(first.Data, all.Data[:1]) {
			t.Errorf("%s?limit=1: total %d, data %v", path, first.Pagination.Total, first.Data)
		}

		// A search sees the whole collection, whatever the limit.
		email := all.Data[90]["email"].(string)
		found, _ := get[page](t, router, path+"?limit=1&search_fields=email&q="+email)
		if len(found.Data) != 1 || found.Data[0]["email"] != email {
			t.Errorf("%s: search for record 91 by email found %v", path, found.Data)
		}
	}
}

func TestDatasetSelection(t *testing.T) {
	router, _ := newTestRouter(t, off)
	base, status := get[page](t, router, "/users")
	if status != "MISS" {
		t.Errorf("X-Cache %q with the cache off, want MISS", status)
	}
	// Browsers send this on reload and with dev tools open.
	reload, _ := get[page](t, router, "/users", "Cache-Control", "no-cache")
	if !reflect.DeepEqual(base, reload) {
		t.Error("Cache-Control: no-cache changed the data")
	}

	for _, tc := range []struct {
		name, path string
		headers    []string
		repeatable bool
	}{
		{"tenant a", "/users", []string{"X-Tenant-ID", "a"}, true},
		{"tenant b", "/users", []string{"X-Tenant-ID", "b"}, true},
		{"locale", "/users?locale=ja-JP", nil, true},
		{"skip_cache", "/users?skip_cache=true", nil, false},
		{"skip_cache in a locale", "/users?skip_cache=true&locale=ja-JP", nil, false},
		{"skip_cache on one record", "/users/42?skip_cache=true", nil, false},
	} {
		first, status := get[map[string]any](t, router, tc.path, tc.headers...)
		second, _ := get[map[string]any](t, router, tc.path, tc.headers...)
		if status != "BYPASS" {
			t.Errorf("%s: X-Cache %q, want BYPASS", tc.name, status)
		}
		if same := reflect.DeepEqual(first, second); same != tc.repeatable {
			t.Errorf("%s: repeatable is %v, want %v", tc.name, same, tc.repeatable)
		}
	}

	a, _ := get[page](t, router, "/users", "X-Tenant-ID", "a")
	b, _ := get[page](t, router, "/users", "X-Tenant-ID", "b")
	one, _ := get[map[string]any](t, router, "/users/7", "X-Tenant-ID", "a")
	if reflect.DeepEqual(a.Data[0], b.Data[0]) || reflect.DeepEqual(a.Data[0], base.Data[0]) {
		t.Error("tenants share data")
	}
	if !reflect.DeepEqual(one, a.Data[6]) {
		t.Error("a tenant's single record differs from its collection")
	}
}

func TestCachedDataMatchesGeneratedData(t *testing.T) {
	config := cache.Config{ItemsPerResource: 100, MaxItemsPerResource: 1000, Seed: 42}
	config.Mode = cache.CacheModeLocal
	cached, _ := newTestRouter(t, config)
	config.Mode = cache.CacheModeOff
	generated, _ := newTestRouter(t, config)

	for _, path := range []string{"/users", "/users/42"} {
		want, _ := get[map[string]any](t, generated, path)
		got, status := get[map[string]any](t, cached, path)
		if status != "HIT" || !reflect.DeepEqual(got, want) {
			t.Errorf("%s: X-Cache %q, data matches: %v", path, status, reflect.DeepEqual(got, want))
		}
	}
	other, _ := newTestRouter(t, off)
	a, _ := get[page](t, generated, "/users")
	b, _ := get[page](t, other, "/users")
	if reflect.DeepEqual(a, b) {
		t.Error("CACHE_SEED has no effect")
	}
}

func TestPutEchoesTheRecordItUpdates(t *testing.T) {
	router, _ := newTestRouter(t, off)
	want, _ := get[map[string]any](t, router, "/products/42")
	want["name"] = "changed"

	w := httptest.NewRecorder()
	router.ServeHTTP(w, httptest.NewRequest(http.MethodPut, "/products/42", strings.NewReader(`{"name": "changed"}`)))
	var got map[string]any
	if err := json.Unmarshal(w.Body.Bytes(), &got); err != nil || !reflect.DeepEqual(got, want) {
		t.Errorf("PUT returned %d %v, want %v", w.Code, got, want)
	}
}

func TestFieldsApplyToOneRecordAndToLists(t *testing.T) {
	router, _ := newTestRouter(t, off)
	list, _ := get[page](t, router, "/products?limit=1&offset=41&fields=id,name")
	for _, path := range []string{"/products/42", "/commerce/products/42"} {
		one, _ := get[map[string]any](t, router, path+"?fields=id,name")
		if len(one) != 2 || !reflect.DeepEqual(one, list.Data[0]) {
			t.Errorf("%s returned %v, want %v", path, one, list.Data[0])
		}
	}
}

// An alias must not take over the address of a real resource, as /tasks once did.
func TestEveryResourceServesItsOwnSchema(t *testing.T) {
	router, registry := newTestRouter(t, off)
	for _, name := range registry.GetAllResourceNames() {
		meta, _ := get[struct{ Name string }](t, router, "/"+name+"/meta")
		if meta.Name != name {
			t.Errorf("/%s serves %q", name, meta.Name)
		}
	}
}
