package handlers

import (
	"context"
	"slices"
	"strings"

	"github.com/0xdps/api-mock/go/internal/schema"
	"github.com/0xdps/api-mock/go/internal/store"
)

// BuiltinTemplates presents the embedded registry as a read-only catalog.
type BuiltinTemplates struct {
	registry *schema.Registry
	names    []string
}

func NewBuiltinTemplates(registry *schema.Registry) *BuiltinTemplates {
	names := registry.GetAllResourceNames()
	slices.Sort(names)
	return &BuiltinTemplates{registry: registry, names: names}
}

func (b *BuiltinTemplates) count() int {
	if b == nil {
		return 0
	}
	return len(b.names)
}

func (b *BuiltinTemplates) page(limit, offset int) []store.Template {
	templates := make([]store.Template, 0)
	if offset < b.count() {
		for _, slug := range b.names[offset : offset+min(limit, b.count()-offset)] {
			if tmpl := b.forSlug(slug); tmpl != nil {
				templates = append(templates, *tmpl)
			}
		}
	}
	return templates
}

func (b *BuiltinTemplates) byID(id string) *store.Template {
	if b == nil || !strings.HasPrefix(id, "builtin:") {
		return nil
	}
	return b.forSlug(strings.TrimPrefix(id, "builtin:"))
}

func (b *BuiltinTemplates) BySlug(_ context.Context, slug string) (*store.Template, error) {
	return b.forSlug(slug), nil
}

func (b *BuiltinTemplates) forSlug(slug string) *store.Template {
	entry, found := b.registry.GetSchema(slug)
	if !found {
		return nil
	}
	return &store.Template{
		ID: "builtin:" + slug, UserID: store.SystemUserID, Name: entry.Title,
		Slug: slug, Description: entry.Resource.Description, Visibility: "public",
		Type: "custom", SchemaJSON: string(b.registry.SchemasRaw[slug]), IsFeatured: true,
	}
}
