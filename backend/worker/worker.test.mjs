import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { unstable_dev } from "wrangler";

const backend = fileURLToPath(new URL("../", import.meta.url));
const wrangler = fileURLToPath(import.meta.resolve("wrangler/bin/wrangler.js"));

test("Go Worker serves mocks and enforces D1 account, template, and key rules", async (t) => {
  const fixtureFile = process.env.LEMOCK_REMOTE_TEST_FILE;
  const remote = fixtureFile ? JSON.parse(await readFile(fixtureFile, "utf8")) : null;
  const tokens = remote?.tokens ?? {
    primary: "local-fixture", updated: "local-fixture-updated", other: "local-fixture-other",
  };
  let name = "LeMock Test";
  const worker = remote ? {
    fetch: (path, options) => fetch(new URL(path, remote.url), {
      redirect: "error", signal: AbortSignal.timeout(30_000), ...options,
    }),
    stop: async () => {},
  } : await startLocalWorker(t, () => name);

  try {
    const root = await worker.fetch("/");
    assert.equal(root.status, 200);
    assert.equal((await root.json()).platform, "cloudflare-workers");

    const mock = await worker.fetch("/people/users?count=100", {
      headers: { Origin: "https://www.lemock.dev" },
    });
    assert.equal(mock.status, 200);
    assert.equal(mock.headers.get("Access-Control-Allow-Origin"), "*");
    assert.equal((await mock.json()).length, 100);
    const maxCollection = await worker.fetch("/users?limit=100");
    assert.equal(maxCollection.status, 200);
    assert.equal((await maxCollection.json()).data.length, 100);

    const hugePage = await worker.fetch("/users?page=9223372036854775807&limit=100");
    assert.equal(hugePage.status, 200);
    assert.deepEqual((await hugePage.json()).data, []);

    const echo = await worker.fetch("/echo?tag=sample", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sample: true }),
    });
    assert.equal(echo.status, 200);
    assert.deepEqual((await echo.json()).body, { sample: true });

    const oversizedEcho = await worker.fetch("/echo", {
      method: "POST", body: "x".repeat((256 << 10) + 1),
    });
    assert.equal(oversizedEcho.status, 413);
    await oversizedEcho.json();

    const preflight = await worker.fetch("/me", {
      method: "OPTIONS",
      headers: {
        Origin: "https://www.lemock.dev",
        "Access-Control-Request-Method": "GET",
        "Access-Control-Request-Headers": "authorization,content-type",
      },
    });
    assert.equal(preflight.status, 200);
    assert.equal(preflight.headers.get("Access-Control-Allow-Headers"), "Authorization, Content-Type");
    assert.equal(preflight.headers.get("Access-Control-Allow-Origin"), "*");
    await preflight.text();

    const delay = await worker.fetch("/delay/5");
    assert.equal(delay.status, 200);
    assert.equal((await delay.json()).delay_ms, 5);

    for (const [method, path] of [["POST", "/orders"], ["PUT", "/orders/1"], ["DELETE", "/orders/1"]]) {
      for (const authHeaders of [{}, { "X-API-Key": "mk_invalid" }]) {
        const denied = await worker.fetch(path, { method, headers: authHeaders });
        assert.equal(denied.status, 401, `${method} ${path}`);
        await denied.text();
      }
    }
    const unsupported = await worker.fetch("/orders", { method: "PATCH" });
    assert.equal(unsupported.status, 405);
    assert.match(unsupported.headers.get("Allow"), /POST/);
    assert.match(await unsupported.text(), /Method Not Allowed/);

    const noSession = await worker.fetch("/me");
    assert.equal(noSession.status, 401);
    await noSession.text();
    const invalidSession = await worker.fetch("/me", { headers: { Authorization: "Bearer invalid" } });
    assert.equal(invalidSession.status, 401);
    await invalidSession.text();
    if (!remote) {
      const upstreamError = await worker.fetch("/me", {
        headers: { Authorization: "Bearer local-fixture-upstream-404" },
      });
      assert.equal(upstreamError.status, 502);
      assert.deepEqual(await upstreamError.json(), { error: "auth service error" });
    }

    const headers = { Authorization: `Bearer ${tokens.primary}` };
    const missing = await worker.fetch("/me", { headers });
    assert.equal(missing.status, 404);
    await missing.text();

    const first = await worker.fetch("/auth/sync", { method: "POST", headers });
    assert.equal(first.status, 200);
    const { user } = await first.json();
    assert.equal(user.id, "usr_test");
    assert.equal(user.plan, "free");

    name = "Updated Test Name";
    const second = await worker.fetch("/auth/sync", {
      method: "POST", headers: { Authorization: `Bearer ${tokens.updated}` },
    });
    assert.equal(second.status, 200);
    assert.equal((await second.json()).user.created_at, user.created_at);

    const me = await worker.fetch("/me", { headers });
    assert.equal(me.status, 200);
    assert.equal(me.headers.get("Cache-Control"), "no-store");
    assert.deepEqual(await me.json(), { ...user, name });

    const other = { Authorization: `Bearer ${tokens.other}` };
    const json = async (path, expected, options) => {
      const response = await worker.fetch(path, options);
      assert.equal(response.status, expected, `${options?.method || "GET"} ${path}`);
      return response.json();
    };
    const write = (method, authHeaders, data) => ({
      method,
      headers: { ...authHeaders, "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    await t.test("featured discovery and fork snapshots", async () => {
      const catalog = await json("/templates?limit=1", 200);
      assert.ok(catalog.total > 1);
      const [featured] = catalog.templates;
      assert.equal(featured.is_featured, true);
      const detail = await json(`/templates/${featured.id}`, 200);
      assert.equal(detail.template.slug, featured.slug);
      const generated = await json(`/v1/${featured.slug}?count=2`, 200);
      assert.equal(generated.data.length, 2);
      const fork = await json("/me/templates", 201, write("POST", headers, {
        name: "Saved Fork", slug: "saved-fork", type: "fork", base_schema: featured.slug,
      }));
      assert.deepEqual(JSON.parse(fork.schema_json), JSON.parse(featured.schema_json));
      await json(`/me/templates/${fork.id}`, 200, { method: "DELETE", headers });
    });

    const schemaJSON = JSON.stringify({
      type: "object", properties: { title: { type: "string" } },
    });
    const templateBody = { name: "Private Mock", slug: "private-mock", schema_json: schemaJSON };
    await json("/auth/sync", 200, { method: "POST", headers: other });
    const saved = await json("/me/templates", 201, write("POST", headers, templateBody));
    const path = `/me/templates/${saved.id}`;
    const publicPath = `/templates/${saved.id}`;
    const mockPath = `/t/${saved.id}`;

    await t.test("template ownership, validation, and publication", async () => {
      assert.equal((await json("/me/templates", 200, { headers })).count, 1);
      await json("/me/templates", 409, write("POST", headers, templateBody));
      await json(path, 404, { headers: other });
      await json(path, 404, write("PUT", other, { name: "Cross-tenant edit" }));
      await json(path, 404, { method: "DELETE", headers: other });
      await json(publicPath, 404);
      await json(path, 400, write("PUT", headers, { schema_json: "{}" }));
      const updated = await json(path, 200, write("PUT", headers, { name: "Renamed Mock" }));
      assert.equal(updated.name, "Renamed Mock");
    });

    await t.test("key scopes, rotation, and revocation", async () => {
      const issue = await json("/me/api-keys", 201, write("POST", headers, { name: "Test personal key" }));
      assert.match(issue.raw_key, /^mk_[0-9a-f]{64}$/);
      assert.equal(issue.key.key_hash, undefined);
      const listed = await json("/me/api-keys", 200, { headers });
      assert.equal(listed.keys[0].key_hash, undefined);
      assert.equal(listed.keys[0].raw_key, undefined);

      const personal = { "X-API-Key": issue.raw_key };
      const generated = await json(`${mockPath}?count=2`, 200, { headers: personal });
      assert.equal(generated.data.length, 2);
      const metadata = await json(`${mockPath}/meta`, 200, { headers: personal });
      assert.equal(metadata.template.id, saved.id);

      const created = await json("/orders", 201, write("POST", personal, { note: "new" }));
      assert.equal(created.note, "new");
      assert.ok(created.id);
      const replaced = await json("/orders/42", 200, write("PUT", personal, { note: "changed" }));
      assert.deepEqual([replaced.id, replaced.note], [42, "changed"]);
      const removed = await worker.fetch("/orders/42", { method: "DELETE", headers: personal });
      assert.equal(removed.status, 204);
      assert.equal(await removed.text(), "");

      await json("/me/access-key", 404, { headers: other });
      const rotate = () => json("/me/access-key/regenerate", 201, { method: "POST", headers: other });
      const [accessA, accessB] = await Promise.all([rotate(), rotate()]);
      const active = await json("/me/access-key", 200, { headers: other });
      const current = active.id === accessA.key.id ? accessA : accessB;
      const revoked = current === accessA ? accessB : accessA;
      assert.match(current.raw_key, /^mak_[0-9a-f]{64}$/);

      const access = { Authorization: `Bearer ${current.raw_key}` };
      await json(mockPath, 403, { headers: access });
      await json(path, 200, write("PUT", headers, { visibility: "public" }));
      assert.equal((await json(publicPath, 200)).template.id, saved.id);
      await json(mockPath, 200, { headers: access });
      await json("/orders", 403, write("POST", access, { note: "shared key" }));
      await json(mockPath, 401, { headers: { "X-API-Key": revoked.raw_key } });

      const revokePath = `/me/api-keys/${issue.key.id}`;
      await json(revokePath, 404, { method: "DELETE", headers: other });
      await json(revokePath, 200, { method: "DELETE", headers });
      await json(mockPath, 401, { headers: personal });
      await json("/orders", 401, write("POST", personal, { note: "revoked" }));
      await json(path, 200, { method: "DELETE", headers });
      await json(publicPath, 404);
    });

    await t.test("concurrent create enforces the template limit", async () => {
      const create = (slug) => worker.fetch("/me/templates", write("POST", headers, {
        ...templateBody, slug,
      }));
      for (let i = 0; i < 9; i++) {
        const response = await create(`quota-${i}`);
        assert.equal(response.status, 201);
        await response.json();
      }
      const responses = await Promise.all([create("quota-a"), create("quota-b")]);
      assert.deepEqual(responses.map((response) => response.status).sort(), [201, 403]);
      await Promise.all(responses.map((response) => response.json()));
      assert.equal((await json("/me/templates", 200, { headers })).count, 10);
    });
  } finally {
    await worker.stop();
  }
});

async function startLocalWorker(t, currentName) {
  const state = await mkdtemp(join(tmpdir(), "lemock-worker-"));
  t.after(() => rm(state, { recursive: true, force: true }));

  const auth = createServer((request, response) => {
    const token = request.headers.authorization;
    if (token === "Bearer local-fixture-upstream-404") {
      response.writeHead(404).end("Application not found");
      return;
    }
    if (request.url !== "/v1/me" || !["Bearer local-fixture", "Bearer local-fixture-updated", "Bearer local-fixture-other"].includes(token)) {
      response.writeHead(401).end();
      return;
    }
    const primary = token !== "Bearer local-fixture-other";
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify(primary
      ? { id: "usr_test", email: "test@example.com", name: currentName() }
      : { id: "usr_other", email: "other@example.com", name: "Other User" }));
  });
  auth.listen(0, "127.0.0.1");
  await once(auth, "listening");
  t.after(() => new Promise((resolve, reject) => {
    auth.close((err) => err ? reject(err) : resolve());
  }));

  execFileSync(process.execPath, [wrangler, "d1", "migrations", "apply", "DB", "--local", "--persist-to", state], {
    cwd: backend,
    stdio: "inherit",
  });
  return unstable_dev(join(backend, "worker/entry.mjs"), {
    config: join(backend, "wrangler.jsonc"),
    local: true,
    persistTo: state,
    vars: { NUBE_GATEWAY_URL: `http://127.0.0.1:${auth.address().port}` },
    experimental: {
      disableExperimentalWarning: true,
      disableDevRegistry: true,
      watch: false,
    },
  });

}
