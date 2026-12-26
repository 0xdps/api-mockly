# LeMock API reference

The reference lives with the website, so there is one copy to keep right:

- For people: https://www.lemock.dev/docs
- As plain text, with every field of every resource: https://www.lemock.dev/llms-full.txt

Its source is [`frontend/lib/reference.ts`](../frontend/lib/reference.ts). `pnpm --filter @lemock/frontend test` checks it against the schemas in `shared/schemas` and the generators in [`internal/schema/loader.go`](./internal/schema/loader.go), so update it when you change either.

To see the resources your own copy serves, call `GET /`.
