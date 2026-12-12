CREATE TABLE templates (
    id TEXT NOT NULL PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
    slug TEXT NOT NULL CHECK (
        length(slug) BETWEEN 1 AND 60 AND slug NOT GLOB '*[^a-z0-9-]*'
    ),
    description TEXT NOT NULL DEFAULT '',
    visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('public', 'private')),
    type TEXT NOT NULL DEFAULT 'custom' CHECK (type IN ('custom', 'fork')),
    base_schema TEXT NOT NULL DEFAULT '',
    schema_json TEXT NOT NULL CHECK (json_valid(schema_json) AND length(CAST(schema_json AS BLOB)) <= 65536),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    UNIQUE (user_id, slug),
    CHECK ((type = 'fork' AND length(base_schema) > 0) OR (type = 'custom' AND base_schema = ''))
) STRICT;

CREATE INDEX templates_by_owner ON templates (user_id, created_at DESC, id);
CREATE INDEX public_templates ON templates (created_at DESC, id) WHERE visibility = 'public';

CREATE TABLE api_keys (
    id TEXT NOT NULL PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
    key_hash TEXT NOT NULL UNIQUE CHECK (length(key_hash) = 64),
    key_prefix TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('personal', 'access')),
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) STRICT;

CREATE INDEX api_keys_by_owner ON api_keys (user_id, created_at DESC, id);
CREATE UNIQUE INDEX one_active_access_key ON api_keys (user_id)
    WHERE type = 'access' AND status = 'active';
