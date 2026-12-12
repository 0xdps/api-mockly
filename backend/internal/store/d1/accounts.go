//go:build js && wasm

package d1

import (
	"context"

	"github.com/0xdps/api-mock/go/internal/store"
)

// Accounts stores NubeAuth profiles in the Worker’s D1 database.
type Accounts struct{}

func (Accounts) Sync(ctx context.Context, id, email, name string) (*store.User, error) {
	return first[store.User](ctx, `
		INSERT INTO users (id, email, name)
		VALUES (?, ?, ?)
		ON CONFLICT(id) DO UPDATE SET email = excluded.email, name = excluded.name
		RETURNING id, email, name, plan, created_at
	`, id, email, name)
}

func (Accounts) Get(ctx context.Context, id string) (*store.User, error) {
	return first[store.User](ctx, `
		SELECT id, email, name, plan, created_at FROM users WHERE id = ?
	`, id)
}
