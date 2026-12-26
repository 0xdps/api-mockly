// What a visitor can order, and how that turns into a URL, a dish and code to copy.
// No imports, so `node --test lib/order.test.mjs` can load it as is.

export type DishName = 'plain' | 'late' | 'burnt' | 'empty' | 'french' | 'many'

export interface Reply {
  path: string
  status: number // 0 when no answer arrived
  ms: number
  body: string
  records: number
  cache?: string | null
}

export interface Order {
  what: 'a list' | 'one record' | 'the recipe'
  id: string
  limit: number
  page: number
  q: string
  sort: string
  descending: boolean
  held: string[] // fields to leave out
  locale: string
  delay: number
  failures: number // percent
  fresh: boolean
}

export const NEW_ORDER: Order = {
  what: 'a list', id: '1', limit: 10, page: 1, q: '', sort: '', descending: false,
  held: [], locale: '', delay: 0, failures: 0, fresh: false,
}

/** The path and query for an order. Defaults are left out so the URL stays readable. */
export function orderPath(base: string, order: Order, fields: string[]): string {
  if (order.what === 'the recipe') return `${base}/meta`

  const query = new URLSearchParams()
  if (order.what === 'a list') {
    query.set('limit', String(order.limit))
    if (order.page > 1) query.set('page', String(order.page))
    if (order.q.trim()) query.set('q', order.q.trim())
    if (order.sort) {
      query.set('sort', order.sort)
      if (order.descending) query.set('order', 'desc')
    }
  }
  const kept = fields.filter((field) => !order.held.includes(field))
  if (kept.length > 0 && kept.length < fields.length) query.set('fields', kept.join(','))
  if (order.locale) query.set('locale', order.locale)
  if (order.delay > 0) query.set('delay', String(order.delay))
  if (order.failures > 0) query.set('flakyRate', String(order.failures / 100))
  if (order.fresh) query.set('skip_cache', 'true')

  const path = order.what === 'one record' ? `${base}/${encodeURIComponent(order.id.trim() || '1')}` : base
  const search = query.toString().replace(/%2C/g, ',')
  return search ? `${path}?${search}` : path
}

/** The dish shows what came back, not what was asked for. */
export function dishFor(reply: Reply): DishName {
  if (reply.status === 0 || reply.status === 204) return 'empty'
  if (reply.status >= 400) return 'burnt'
  if (reply.records === 0) return 'empty'
  if (reply.ms >= 1000) return 'late'
  if (reply.path.includes('locale=')) return 'french'
  if (reply.records >= 50) return 'many'
  return 'plain'
}

export function snippets(url: string, key?: string): Record<string, string> {
  return {
    curl: key ? `curl "${url}" \\\n  -H "X-API-Key: ${key}"` : `curl "${url}"`,
    JavaScript: `const response = await fetch('${url}'${key ? `, {\n  headers: { 'X-API-Key': '${key}' },\n}` : ''})\nconst data = await response.json()`,
    Python: `import requests\n\nresponse = requests.get(\n    '${url}',${key ? `\n    headers={'X-API-Key': '${key}'},` : ''}\n)\ndata = response.json()`,
    Go: `req, err := http.NewRequest("GET", "${url}", nil)\nif err != nil {\n    return err\n}\n${key ? `req.Header.Set("X-API-Key", "${key}")\n` : ''}resp, err := http.DefaultClient.Do(req)\nif err != nil {\n    return err\n}\ndefer resp.Body.Close()`,
  }
}
