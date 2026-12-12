package static

import (
	_ "embed"
	"net/http"
)

//go:embed assets/favicon.png
var faviconPNG []byte

//go:embed assets/favicon.ico
var faviconICO []byte

func ServeIconPNG(w http.ResponseWriter, _ *http.Request) {
	w.Header().Set("Content-Type", "image/png")
	w.Header().Set("Cache-Control", "public, max-age=3600")
	_, _ = w.Write(faviconPNG)
}

func ServeIconICO(w http.ResponseWriter, _ *http.Request) {
	w.Header().Set("Content-Type", "image/vnd.microsoft.icon")
	w.Header().Set("Cache-Control", "public, max-age=3600")
	_, _ = w.Write(faviconICO)
}
