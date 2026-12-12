//go:build js && wasm

package d1

import (
	"context"
	"strings"

	"github.com/0xdps/api-mock/go/internal/store"
	"github.com/google/uuid"
)

type Templates struct{}

const templateColumns = `id, user_id, name, slug, description, visibility, type,
	base_schema, schema_json, created_at, updated_at`

func (Templates) Create(ctx context.Context, tmpl *store.Template) (*store.Template, error) {
	row, err := first[store.Template](ctx, `
		INSERT INTO templates (id, user_id, name, slug, description, visibility, type, base_schema, schema_json)
		SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?
		WHERE (SELECT COUNT(*) FROM templates WHERE user_id = ?) < ?
		RETURNING `+templateColumns,
		uuid.NewString(), tmpl.UserID, tmpl.Name, tmpl.Slug, tmpl.Description, tmpl.Visibility,
		tmpl.Type, tmpl.BaseSchema, tmpl.SchemaJSON, tmpl.UserID, store.FreeTierMaxTemplates)
	if err == nil && row == nil {
		return nil, store.ErrTemplateLimit
	}
	return row, templateError(err)
}

func (Templates) ListByUser(ctx context.Context, userID string) ([]store.Template, error) {
	return all[store.Template](ctx, `SELECT `+templateColumns+`
		FROM templates WHERE user_id = ? ORDER BY created_at DESC, id`, userID)
}

func (Templates) CountPublic(ctx context.Context) (int, error) {
	row, err := first[struct{ Count int }](ctx, `
		SELECT COUNT(*) AS count FROM templates WHERE visibility = 'public'`)
	if err != nil {
		return 0, err
	}
	return row.Count, nil
}

func (Templates) ListPublic(ctx context.Context, limit, offset int) ([]store.Template, error) {
	return all[store.Template](ctx, `SELECT `+templateColumns+`
		FROM templates WHERE visibility = 'public' ORDER BY created_at DESC, id LIMIT ? OFFSET ?`, limit, offset)
}

func (Templates) GetByID(ctx context.Context, id string) (*store.Template, error) {
	return first[store.Template](ctx, `SELECT `+templateColumns+` FROM templates WHERE id = ?`, id)
}

func (Templates) GetPublicByID(ctx context.Context, id string) (*store.Template, error) {
	return first[store.Template](ctx, `SELECT `+templateColumns+`
		FROM templates WHERE id = ? AND visibility = 'public'`, id)
}

func (Templates) Update(ctx context.Context, id, userID string, patch map[string]any) (*store.Template, error) {
	row, err := first[store.Template](ctx, `
		UPDATE templates SET name = COALESCE(?, name), slug = COALESCE(?, slug),
			description = COALESCE(?, description), visibility = COALESCE(?, visibility),
			schema_json = COALESCE(?, schema_json), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
		WHERE id = ? AND user_id = ? RETURNING `+templateColumns,
		patch["name"], patch["slug"], patch["description"], patch["visibility"], patch["schema_json"], id, userID)
	return row, templateError(err)
}

func (Templates) Delete(ctx context.Context, id, userID string) error {
	row, err := first[struct{ ID string }](ctx, `
		DELETE FROM templates WHERE id = ? AND user_id = ? RETURNING id`, id, userID)
	if err == nil && row == nil {
		return store.ErrNotFound
	}
	return err
}

func templateError(err error) error {
	if err != nil && strings.Contains(err.Error(), "UNIQUE constraint failed: templates.user_id, templates.slug") {
		return store.ErrTemplateSlug
	}
	return err
}
