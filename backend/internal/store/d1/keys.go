//go:build js && wasm

package d1

import (
	"context"
	"time"

	"github.com/0xdps/api-mock/go/internal/store"
	"github.com/google/uuid"
)

type APIKeys struct{}

const keyColumns = `id, user_id, name, key_prefix, type, status, created_at`
const insertKey = `INSERT INTO api_keys
	(id, user_id, name, key_hash, key_prefix, type, status, created_at)
	VALUES (?, ?, ?, ?, ?, ?, 'active', ?)`

func (APIKeys) CreatePersonalKey(ctx context.Context, userID, name string) (*store.APIKey, string, error) {
	return issue(ctx, userID, name, "personal", store.PersonalKeyPrefix)
}

func (APIKeys) CreateAccessKey(ctx context.Context, userID string) (*store.APIKey, string, error) {
	return issue(ctx, userID, "User Access Key", "access", store.AccessKeyPrefix)
}

func issue(ctx context.Context, userID, name, kind, prefix string) (*store.APIKey, string, error) {
	raw, hash, err := store.GenerateKey(prefix)
	if err != nil {
		return nil, "", err
	}
	key := &store.APIKey{
		ID: uuid.NewString(), UserID: userID, Name: name,
		KeyPrefix: raw[:len(prefix)+8], Type: kind, Status: "active",
		CreatedAt: time.Now().UTC().Format(time.RFC3339Nano),
	}
	insert := statement{insertKey, []any{key.ID, userID, name, hash, key.KeyPrefix, kind, key.CreatedAt}}
	statements := []statement{insert}
	if kind == "access" {
		statements = []statement{
			{`UPDATE api_keys SET status = 'revoked' WHERE user_id = ? AND type = 'access' AND status = 'active'`, []any{userID}},
			insert,
		}
	}
	if _, err := query(ctx, "batch", statements...); err != nil {
		return nil, "", err
	}
	return key, raw, nil
}

func (APIKeys) GetByRawKey(ctx context.Context, raw string) (*store.APIKey, error) {
	return first[store.APIKey](ctx, `SELECT `+keyColumns+`
		FROM api_keys WHERE key_hash = ? AND status = 'active'`, store.HashKey(raw))
}

func (APIKeys) ListByUser(ctx context.Context, userID string) ([]store.APIKey, error) {
	return all[store.APIKey](ctx, `SELECT `+keyColumns+`
		FROM api_keys WHERE user_id = ? ORDER BY created_at DESC, id`, userID)
}

func (APIKeys) GetAccessKeyInfo(ctx context.Context, userID string) (*store.APIKey, error) {
	return first[store.APIKey](ctx, `SELECT `+keyColumns+`
		FROM api_keys WHERE user_id = ? AND type = 'access' AND status = 'active'`, userID)
}

func (APIKeys) Revoke(ctx context.Context, id, userID string) error {
	row, err := first[struct{ ID string }](ctx, `
		UPDATE api_keys SET status = 'revoked' WHERE id = ? AND user_id = ? AND status = 'active'
		RETURNING id`, id, userID)
	if err == nil && row == nil {
		return store.ErrNotFound
	}
	return err
}
