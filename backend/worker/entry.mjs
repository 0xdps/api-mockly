import goWorker from "./dist/worker.mjs";

export default {
  fetch(request, env, ctx) {
    const bindings = {
      NUBE_GATEWAY_URL: env.NUBE_GATEWAY_URL,
      NUBE_HTTP: {
        fetch: (request, init) => fetch(request, {
          ...init,
          signal: AbortSignal.timeout(10_000),
        }),
      },
      D1_QUERY: async (operation, statements) => {
        const prepared = statements.map(([sql, args]) => env.DB.prepare(sql).bind(...args));
        switch (operation) {
          case "first": {
            const row = await prepared[0].first();
            return row === null ? null : JSON.stringify(row);
          }
          case "all": {
            const { results } = await prepared[0].all();
            return JSON.stringify(results);
          }
          case "batch":
            await env.DB.batch(prepared);
            return null;
          default:
            throw new Error("Invalid D1 operation");
        }
      },
    };
    return goWorker.fetch(request, bindings, ctx);
  },
};
