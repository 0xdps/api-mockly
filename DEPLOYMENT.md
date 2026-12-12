# Deploy LeMock

LeMock runs on two Cloudflare Workers in the same account.

| Service | Configuration | URL |
|---|---|---|
| `lemock-api` | `backend/wrangler.jsonc` | https://api.lemock.dev |
| `lemock-frontend` | `frontend/wrangler.jsonc` | https://www.lemock.dev |

The apex `lemock.dev` redirects to `www.lemock.dev`.

## Automatic deployment

GitHub Actions runs the production deployment after the API and frontend
checks pass on a push to `trunk`. It builds the frontend with its public
production settings, applies pending D1 migrations, deploys both Workers,
and checks both public hostnames. Pull requests run the checks only.

Add `CLOUDFLARE_API_TOKEN` as a GitHub Actions repository secret. Scope the
token to the LeMock account and zone, with Workers Scripts Write, D1 Write,
and Workers Routes Write. An optional GitHub Actions variable named
`NEXT_PUBLIC_NUBE_APP_ID` overrides the current public LeMock app ID.

Use GitHub Actions as the production deployer. Disable the existing
Cloudflare Git Builds trigger for the frontend when switching over so both
systems do not deploy on the same push.

## Manual deployment

Run `pnpm install --frozen-lockfile` from the repository root. For a local
deployment, authenticate with Wrangler or supply `CLOUDFLARE_API_TOKEN`.

| Command | Action |
|---|---|
| `pnpm run deploy` | Deploy both Workers |
| `pnpm run deploy:api` | Apply pending production D1 migrations and deploy the API |
| `pnpm run deploy:frontend` | Build and deploy the frontend |

## API

The Go backend compiles to WebAssembly. The `lemock-db` D1 database stores
accounts, saved templates, and API-key hashes. Wrangler uses local D1 storage
for development.

From the repository root:

```bash
pnpm run deploy:api
```

Run `pnpm --filter @lemock/backend worker:test` to test the API with local D1
and a NubeAuth fixture.

## Frontend

OpenNext builds the Next.js application as a Cloudflare Worker with static
assets. Set the public URLs and NubeAuth settings before building.

| Variable | Production value |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://api.lemock.dev` |
| `NEXT_PUBLIC_APP_URL` | `https://www.lemock.dev` |
| `NEXT_PUBLIC_SITE_URL` | `https://www.lemock.dev` |
| `NEXT_PUBLIC_NUBE_GATEWAY_URL` | `https://api.nubeauth.com` |
| `NEXT_PUBLIC_NUBE_APP_ID` | The LeMock app ID in NubeAuth |

```bash
pnpm run deploy:frontend
```

Visit the [API](https://api.lemock.dev/), [website](https://www.lemock.dev/),
and [docs](https://www.lemock.dev/docs) after deployment.


## Recreate missing Cloudflare resources

The Wrangler configs provision the Workers on their first deployment. If
the production D1 database is missing, create it with
`pnpm --filter @lemock/backend exec wrangler d1 create lemock-db`, then put
the returned ID in `backend/wrangler.jsonc`. Restore any retained data
before routing live traffic. The `lemock.dev` Cloudflare zone must be active
and the two custom hostnames available for the Worker deployment.
