<div align="center">
  <img src="assets/logo.png" alt="LeMock Logo" width="120" height="120">
  <h1>LeMock</h1>
  <p><strong>Free mock API service for testing and development</strong></p>
  <p>A modern, schema-driven alternative to JSONPlaceholder</p>
</div>

---

🌐 **Live:** https://www.lemock.dev
📚 **Docs:** https://www.lemock.dev/docs
🎮 **Playground:** https://www.lemock.dev/playground
🤖 **AI-readable:** https://www.lemock.dev/llms.txt

## ✨ Features

### API Features

- 🚀 **Schema-Driven** — Add new endpoints by creating a JSON schema. Zero code changes needed.
- 🎯 **100 Resources** — From users to weather, stocks to movies
- 📂 **14 Categories** — People, Commerce, Business, Content, Social, Media, Travel, Location, Finance, Food, Education, Sports, Productivity, Reference
- 💡 **Realistic Data** — Powered by gofakeit with 200+ [generators](https://www.lemock.dev/docs#generators)
- 🔄 **Repeatable** — The same request always returns the same records, so tests can check exact values
- 🆓 **Free Forever** — No rate limits, no account required to read built-in resources (writes need a free API key)

### Query Features

- 📄 **Pagination** — `page`, `limit`, `offset`
- 🔀 **Sorting** — `sort` + `order` on any field
- 🔍 **Full-text search** — `q` with optional `search_fields` targeting
- 🎯 **Filtering** — Exact, range (`>`, `<`, `>=`, `<=`), and substring (`~contains`, `~startsWith`, `~endsWith`) operators
- ✂️ **Field selection** — `fields=id,name,price`
- 🌍 **Locale** — `?locale=en-IN` generates locale-aware names, cities, phones (10 locales)

### Middleware & Testing

- ⏱️ **Delay** — `?delay=2000` simulates slow responses (max 30s)
- 🎲 **Chaos** — `?flakyRate=0.3` randomly returns 503s
- 🚫 **Random data** — `?skip_cache=true` returns different records each time
- 🏢 **Multi-tenancy** — `X-Tenant-ID` header gives each tenant its own records
- 🔍 **Tracing** — `X-Request-ID` header

### Frontend

- 🎨 **Next.js 16** + React 19, TypeScript, Tailwind CSS
- 🎮 **Interactive Playground** — Live request/response, 5 utility tools
- 📚 **Docs at `/docs`** — Complete API reference with code examples
- 🤖 **AI-friendly** — `/llms.txt` and `/llms-full.txt` for LLM tools
- 🌐 **Hosted on Cloudflare** via OpenNext

## 📦 Project Structure

```
api-mockly/
├── backend/              # Go API server (chi router, gofakeit)
│   ├── cmd/server/       # Entry point
│   ├── internal/         # Handlers, middleware, schema loader, cache
│   └── Dockerfile        # Multi-stage Docker build
├── frontend/             # Next.js 16 website
│   ├── app/              # Pages: /, /docs, /playground, /templates, /resources
│   ├── components/       # React components
│   ├── lib/              # API client, schemas manifest
│   └── wrangler.jsonc    # Cloudflare Workers / Pages config
├── shared/               # Source of truth
│   ├── schemas/          # JSON Schema definitions (one file per resource)
│   └── scripts/          # generate-types.js (auto-generates frontend types)
├── Dockerfile            # Root-level Docker build (used by Railway)
├── railway.toml          # Railway deployment config
└── Makefile              # Dev helpers
```

## 🚀 Quick Start

### Prerequisites

- Go 1.23+
- Node.js 20+
- pnpm 9+

### 1. Clone & install

```bash
git clone https://github.com/0xdps/api-mockly.git
cd api-mockly
pnpm install
```

### 2. Start both services

```bash
pnpm run dev
```

This runs:
- ✅ Schema generation (`shared/schemas/` → `frontend/lib/schemas-manifest.ts`)
- ✅ Go API at http://localhost:8080
- ✅ Next.js site at http://localhost:3000

Or run individually:

```bash
# Backend only
make api-dev

# Frontend only
pnpm --filter frontend dev
```

### 3. Try it

```bash
# Built-in resource — no auth
curl "http://localhost:8080/products?limit=5&sort=price&order=asc"

# Search
curl "http://localhost:8080/users?q=alice&limit=5"

# Single item
curl "http://localhost:8080/products/42"

# Schema metadata
curl "http://localhost:8080/products/meta"
```

## Deployment

See the [deployment guide](DEPLOYMENT.md) for Cloudflare setup, manual commands, and automatic deployment from `trunk`.

## 📚 Available Resources (100 Endpoints)

Resources are organized into 14 categories:

| Group | Count | Resources |
|---|---|---|
| 🛒 Commerce | 14 | products, orders, payments, coupons, categories, tags, carts, wishlists, promotions, discounts, returns, refunds, shipping, inventory |
| 💼 Business | 12 | companies, organizations, jobs, meetings, invoices, subscriptions, clients, contracts, proposals, departments, vendors, reports |
| ✈️ Travel | 10 | hotels, flights, restaurants, properties, cars, tours, attractions, bookings, destinations, travelguides |
| 👥 People | 10 | users, contacts, students, players, employees, customers, profiles, authors, instructors, mentors |
| 🎬 Media | 10 | movies, books, albums, videos, images, songs, playlists, photos, audios, streams |
| 💬 Social | 9 | comments, reviews, messages, notifications, testimonials, likes, shares, followers, mentions |
| 📝 Content | 8 | articles, posts, news, podcasts, blogs, tutorials, guides, documents |
| ✅ Productivity | 6 | todos, notes, projects, tasks, tickets, events |
| 🌍 Location | 6 | countries, cities, weather, states, regions, coordinates |
| 💰 Finance | 6 | currencies, stocks, crypto, transactions, accounts, budgets |
| 📚 Reference | 3 | faqs, quotes, languages |
| 🍔 Food | 3 | recipes, ingredients, dishes |
| ⚽ Sports | 2 | matches, teams |
| 🎓 Education | 1 | courses |

All accessible at `GET https://api.lemock.dev/{resource}`.

## 🎯 Adding a New Resource

Create a JSON schema in `shared/schemas/{group}/your-resource.json`:

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "Widget",
  "type": "object",
  "x-resource": {
    "name": "widgets",
    "singular": "widget",
    "description": "Example widget resource",
    "group": "commerce"
  },
  "properties": {
    "id": {
      "type": "integer",
      "x-generator": "random_int",
      "x-generator-params": { "min": 1, "max": 10000 }
    },
    "name": { "type": "string", "x-generator": "word" },
    "price": { "type": "number", "x-generator": "price" },
    "in_stock": { "type": "boolean", "x-generator": "bool" }
  }
}
```

Then restart the API — `GET /widgets` is live. Types are auto-generated on the next `pnpm build`.

See the full generator list in [`backend/internal/schema/loader.go`](./backend/internal/schema/loader.go).

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **API language** | Go 1.23 |
| **API router** | chi v5 |
| **Data generation** | gofakeit/v7 |
| **Database** | Cloudflare D1 |
| **Cache** | Redis + in-memory |
| **API deployment** | Cloudflare Workers (Go/Wasm) |
| **Frontend framework** | Next.js 16 / React 19 |
| **Frontend language** | TypeScript |
| **Styling** | Tailwind CSS |
| **Frontend adapter** | OpenNext for Cloudflare |
| **Frontend deployment** | Cloudflare Workers / Pages |

## 📖 Documentation

| File | Contents |
|---|---|
| [lemock.dev/docs](https://www.lemock.dev/docs) | Human-readable full API reference |
| [lemock.dev/llms.txt](https://www.lemock.dev/llms.txt) | Concise AI/LLM-readable reference |
| [lemock.dev/llms-full.txt](https://www.lemock.dev/llms-full.txt) | Full API reference for AI code generation |
| [frontend/lib/reference.ts](./frontend/lib/reference.ts) | Source of both llms files and the tables on `/docs` |
| [DEPLOYMENT.md](./DEPLOYMENT.md) | Detailed deployment guide |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | Contribution guidelines |
| [CHANGELOG.md](./CHANGELOG.md) | Version history |

## 🤝 Contributing

Contributions welcome! The easiest contribution is a new schema — no Go knowledge needed.

1. Fork the repo
2. Add `shared/schemas/{group}/your-resource.json`
3. Run `pnpm run dev` and test `http://localhost:8080/your-resource`
4. Open a PR

See [CONTRIBUTING.md](./CONTRIBUTING.md) for full guidelines.

## 📄 License

MIT — see [LICENSE](./LICENSE)

## 🙏 Acknowledgments

- [gofakeit](https://github.com/brianvoe/gofakeit) — fake data generation
- [chi](https://github.com/go-chi/chi) — Go HTTP router
- [Next.js](https://nextjs.org/) — React framework
- [OpenNext for Cloudflare](https://github.com/opennextjs/opennextjs-cloudflare) — Cloudflare adapter

---

**Made with ❤️ by [Devendra Pratap](https://github.com/0xdps)**


