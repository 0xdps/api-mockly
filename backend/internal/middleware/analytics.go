package middleware

import (
	"bytes"
	"encoding/json"
	"log"
	"net/http"
	"net/url"
	"time"

	"github.com/go-chi/chi/v5"
	chimiddleware "github.com/go-chi/chi/v5/middleware"
	"github.com/google/uuid"
)

type dataflareTracker struct {
	enabled    bool
	project    string
	hostname   string
	collectURL string
	client     *http.Client
	events     chan []byte
}

type dataflareBatch struct {
	Project string           `json:"project"`
	Events  []dataflareEvent `json:"events"`
}

type dataflareEvent struct {
	ID         string         `json:"id"`
	Event      string         `json:"event"`
	Timestamp  int64          `json:"ts"`
	DistinctID string         `json:"distinct_id"`
	URL        string         `json:"url"`
	Properties map[string]any `json:"props"`
}

func NewBackendAnalyticsMiddleware(enabled bool, project, collectURL, hostname string) func(http.Handler) http.Handler {
	tracker := &dataflareTracker{
		enabled:    enabled && project != "" && collectURL != "",
		project:    project,
		hostname:   hostname,
		collectURL: collectURL,
		client: &http.Client{
			Timeout: 1500 * time.Millisecond,
		},
		events: make(chan []byte, 1024),
	}

	if tracker.enabled {
		go tracker.runWorker()
		log.Printf("📈 Backend analytics enabled (endpoint: %s)", tracker.collectURL)
	} else {
		log.Printf("📈 Backend analytics disabled")
	}

	return func(next http.Handler) http.Handler {
		if !tracker.enabled {
			return next
		}

		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			start := time.Now()
			rec := chimiddleware.NewWrapResponseWriter(w, r.ProtoMajor)

			next.ServeHTTP(rec, r)

			status := rec.Status()
			if status == 0 {
				status = http.StatusOK
			}
			tracker.trackRequest(r, status, time.Since(start).Milliseconds())
		})
	}
}

func (t *dataflareTracker) runWorker() {
	for payload := range t.events {
		req, err := http.NewRequest(http.MethodPost, t.collectURL, bytes.NewReader(payload))
		if err != nil {
			continue
		}

		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("User-Agent", "api-mockly-backend-analytics/1.0")

		resp, err := t.client.Do(req)
		if err != nil {
			continue
		}

		_ = resp.Body.Close()
	}
}

func (t *dataflareTracker) trackRequest(r *http.Request, status int, durationMs int64) {
	if shouldSkipAnalyticsPath(r.URL.Path) {
		return
	}

	routePattern := ""
	if routeCtx := chi.RouteContext(r.Context()); routeCtx != nil {
		routePattern = routeCtx.RoutePattern()
	}

	routePath := routePattern
	if routePath == "" {
		routePath = "/"
	}
	eventURL := url.URL{Scheme: "https", Host: t.hostname, Path: routePath}
	payload := dataflareBatch{
		Project: t.project,
		Events: []dataflareEvent{{
			ID:         uuid.NewString(),
			Event:      "api_request_completed",
			Timestamp:  time.Now().UnixMilli(),
			DistinctID: "server:" + t.hostname,
			URL:        eventURL.String(),
			Properties: map[string]any{
				"method":      r.Method,
				"route":       routePattern,
				"status":      status,
				"duration_ms": durationMs,
				"has_query":   r.URL.RawQuery != "",
				"source":      "backend",
			},
		}},
	}

	encoded, err := json.Marshal(payload)
	if err != nil {
		return
	}

	select {
	case t.events <- encoded:
	default:
		// Drop event when buffer is full to avoid impacting API latency.
	}
}

func shouldSkipAnalyticsPath(path string) bool {
	switch path {
	case "/favicon.ico", "/favicon.png", "/favicon.svg", "/":
		return true
	default:
		return false
	}
}
