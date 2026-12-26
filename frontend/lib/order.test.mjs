import assert from 'node:assert/strict'
import { test } from 'node:test'
import { NEW_ORDER, dishFor, orderPath, snippets } from './order.ts'

const FIELDS = ['id', 'name', 'price']
const path = (changes) => orderPath('/products', { ...NEW_ORDER, ...changes }, FIELDS)

test('an order becomes a URL with only what was asked for', () => {
  assert.equal(path({}), '/products?limit=10')
  assert.equal(path({ limit: 5, page: 2, sort: 'price', descending: true }), '/products?limit=5&page=2&sort=price&order=desc')
  assert.equal(path({ held: ['price'] }), '/products?limit=10&fields=id,name')
  assert.equal(path({ held: FIELDS }), '/products?limit=10', 'holding everything asks for everything')
  assert.equal(path({ delay: 1500, failures: 30, fresh: true, locale: 'fr-FR' }), '/products?limit=10&locale=fr-FR&delay=1500&flakyRate=0.3&skip_cache=true')
  assert.equal(path({ what: 'one record', id: ' 42 ', q: 'ignored', sort: 'price' }), '/products/42')
  assert.equal(path({ what: 'one record', id: '../x?y' }), '/products/..%2Fx%3Fy')
  assert.equal(path({ what: 'the recipe', delay: 500 }), '/products/meta')
})

test('typed text cannot break out of the copied code', () => {
  const url = `https://api.lemock.dev${path({ q: `"'\`$(x)\\` })}`
  for (const code of Object.values(snippets(url))) assert.ok(code.includes(url))
  assert.doesNotMatch(url, /["'`$\\]/)
})

test('the dish shows what came back', () => {
  const reply = { path: '/users?limit=4', status: 200, ms: 30, body: '', records: 4 }
  const dish = (changes) => dishFor({ ...reply, ...changes })
  assert.equal(dish({}), 'plain')
  assert.equal(dish({ status: 503, ms: 5000 }), 'burnt')
  assert.equal(dish({ status: 0 }), 'empty')
  assert.equal(dish({ records: 0, ms: 5000 }), 'empty')
  assert.equal(dish({ ms: 3010 }), 'late')
  assert.equal(dish({ records: 100 }), 'many')
  assert.equal(dish({ path: '/users?locale=fr-FR' }), 'french')
})
