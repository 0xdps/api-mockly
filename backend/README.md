# LeMock API - Go Backend

Modern, schema-driven mock API service built with Go and chi router.

**Production API:** https://api.lemock.dev

## Cloudflare Worker

The backend Worker runs the Go router as WebAssembly. The JavaScript entry
point supplies the D1 binding and the outbound HTTP transport. Schemas come
from `shared/schemas` at build time. Built-in resources are generated on
demand. `POST`, `PUT` and `DELETE` on them need a personal `mk_` API key and
return a realistic response without storing anything.

Use Go 1.26.4, Node 24, and pnpm 9. From the repository root:

```bash
pnpm install --frozen-lockfile
pnpm --filter @lemock/backend worker:migrate
pnpm --filter @lemock/backend worker:dev
```

Wrangler builds the Wasm module and serves the API at
`http://localhost:8787`. The local D1 migration supports `POST /auth/sync`
and `GET /me` with a NubeAuth bearer token. The test runs with a local
NubeAuth fixture and a fresh local D1 database.

```bash
pnpm --filter @lemock/backend worker:test
```

Wrangler uses local D1 storage for local development. The Worker stores accounts,
saved templates, and API-key hashes in D1. Built-in templates come from the
embedded schemas and appear alongside public saved templates in `GET /templates`.

Sync the signed-in NubeAuth account with `POST /auth/sync` before creating
templates or keys. The management endpoints use the NubeAuth bearer token.
Use `X-API-Key` or `Authorization: Bearer <api-key>` to generate data at
`GET /t/{templateId}`. Personal keys access their owner's templates. Access
keys access public templates. Generate an access key from the dashboard or
with `POST /me/access-key/regenerate`. The raw key is shown once.

### Cloudflare deployment

The `lemock-api` Worker serves `https://api.lemock.dev` and binds the
`lemock-db` database. From the repository root:

```bash
pnpm --filter @lemock/backend exec wrangler d1 migrations apply lemock-db --remote
pnpm --filter @lemock/backend exec wrangler deploy
```

## Tech Stack

- **Go 1.23+**
- **chi router** - Lightweight, idiomatic HTTP router
- **gofakeit v7** - Realistic fake data generation (200+ generators)
- **Embedded schemas** - No external files needed
- **Cloudflare Workers** - Production deployment

## Project Structure

```
backend/
├── cmd/
│   └── server/              # Main application entry point
│       └── main.go
├── internal/                # Private application code
│   ├── handlers/
│   │   └── dynamic.go       # Dynamic route handlers
│   ├── middleware/
│   │   └── cors.go          # CORS middleware
│   ├── schema/
│   │   ├── loader.go        # Schema registry
│   │   └── embedded/        # Embedded JSON schemas
│   │       ├── user.json
│   │       ├── post.json
│   │       ├── product.json
│   │       └── ...
│   └── static/
│       ├── assets.go        # Embedded static assets
│       └── favicon.go       # Favicon handlers
├── Dockerfile               # Multi-stage Docker build
├── fly.toml                 # Fly.io deployment config
├── Makefile                 # Build commands
├── go.mod                   # Go dependencies
└── README.md                # This file
```

## Quick Start

### Run Locally

```bash
cd backend
go run cmd/server/main.go
```

Server runs on **http://localhost:8080**

### Run tests

```bash
cd backend
go test ./...
```

### Build Binary

```bash
cd backend
go build -o bin/server ./cmd/server
./bin/server
```

### Test Endpoints

```bash
# Health check / API info
curl http://localhost:8080/

# Get users
curl http://localhost:8080/users?limit=5

# Get single user
curl http://localhost:8080/users/123

# Get resource metadata
curl http://localhost:8080/users/meta

# Production API
curl https://api.lemock.dev/users?limit=5
```

## Deployment

See the [deployment guide](../DEPLOYMENT.md) for Cloudflare setup, manual commands, and automatic deployment from `trunk`.

## Router: Chi vs Gin

We use **chi** instead of Gin for several advantages:

### Why Chi?

- **Lightweight** - Minimal dependencies, just standard library
- **Idiomatic** - Uses standard `http.Handler` interface
- **Better Routing** - More flexible routing patterns and middleware composition
- **No Hidden Magic** - Explicit, straightforward code
- **Standard Library** - Uses `net/http` directly, better compatibility

### Migration Notes

**Gin:**
```go
r.GET("/users/:id", handler)
c.Param("id")
c.JSON(200, data)
```

**Chi:**
```go
r.Get("/users/{id}", handler)
chi.URLParam(r, "id")
json.NewEncoder(w).Encode(data)
```

## Features

### Schema-Driven Architecture
- Add JSON schemas to auto-generate endpoints
- No code changes needed for new resources
- Custom routes and aliases support
- Meta endpoint for each resource

### Advanced Query Features
- **Pagination:** page, limit, offset parameters (default: page=1, limit=10, max: 100)
- **Sorting:** Sort by any field with asc/desc order
- **Search:** Full-text search with optional field targeting (q, search, search_fields)
- **Filtering:** Filter by exact match, range, contains, startsWith, endsWith
- **Field Selection:** Return only specific fields to reduce payload size

### Global Middleware
- **Delay Simulation:** ?delay=ms (max: 30,000ms)
- **Chaos Engineering:** ?flakyRate=0.0-1.0 (random failures)
- **Cache Control:** ?skip_cache=true (bypass cache)
- **Field Filtering:** ?fields=id,name,email (select fields)
- **Multi-tenancy:** X-Tenant-ID header
- **Idempotency:** Idempotency-Key header on writes (24h TTL, standalone server only)
- **Request Tracing:** X-Request-ID header
- **Pagination:** Automatic pagination middleware
- **Sorting:** Automatic sorting middleware
- **Search:** Automatic search middleware

### Cache System (standalone server only)

The Worker has no cache. It generates the same records from the request each time.

- Redis integration with in-memory fallback
- 10,000 pre-cached items (100 per resource)
- X-Cache response header (HIT/MISS/BYPASS)
- Admin endpoints for stats and refresh
- Consistent data with fixed seed (42)

### Data Generation
- 200+ realistic data generators via gofakeit v7
- Personal: name, email, username, password, avatar
- Location: address, city, country, coordinates
- Internet: URL, domain, IP, UUID, MAC address
- Dates: past, future, date-time, timezone
- Text: word, sentence, paragraph
- Numbers: random_int, float
- [Every generator](https://www.lemock.dev/docs#generators)

### CORS Support
- Enabled by default for all origins
- Perfect for frontend development
- Configurable headers and methods

## API Endpoints

All resources support these endpoints:

- `GET /{resource}` - Get collection with advanced querying
- `GET /{resource}/{id}` - Get single item by ID
- `GET /{resource}/meta` - Get schema metadata

Parameters, filters, headers, errors, template schemas and every resource are in the [API reference](https://www.lemock.dev/docs). Its source is [`frontend/lib/reference.ts`](../frontend/lib/reference.ts).

## Adding New Resources

1. Create a JSON schema in `shared/schemas/{group}/`
2. Run `pnpm --filter @lemock/shared generate-types`, which copies it into `internal/schema/embedded/`
3. Restart the server - routes are generated from the schema

**Example schema:**
```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "Order",
  "x-resource": {
    "name": "orders",
    "singular": "order"
  },
  "properties": {
    "id": {
      "type": "integer",
      "x-generator": "random_int"
    }
  }
}
```

## License

MIT
