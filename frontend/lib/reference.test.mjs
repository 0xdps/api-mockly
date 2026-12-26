import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { API, GENERATORS, OPERATORS, fullReference, shortReference } from './reference.ts'
import { schemasManifest } from './schemas-manifest.ts'

const resources = schemasManifest.map(({ group, schema }) => ({
  group, path: `/${schema['x-resource'].name}`, description: schema.description ?? '',
  fields: Object.entries(schema.properties).map(([name, { type }]) => [name, type]),
}))
const groups = [...new Set(resources.map(({ group }) => group))].map((group) => [group, resources.filter((resource) => resource.group === group)])
const texts = { short: shortReference(groups), full: fullReference(groups, resources) }

test('every generator in the API is documented, and no others', () => {
  const source = readFileSync(new URL('../../backend/internal/schema/loader.go', import.meta.url), 'utf8')
  const generate = source.slice(source.indexOf('func (r *Registry) generateValue(field Field, faker'))
  const real = [...generate.matchAll(/^\tcase (.+):$/gm)].flatMap(([, names]) => [...names.matchAll(/"([^"]+)"/g)].map(([, name]) => name))
  assert.ok(real.length > 200)
  assert.deepEqual(Object.values(GENERATORS).flatMap((names) => names.split(' ')).sort(), real.sort())
})

test('examples only use resources and fields that exist', () => {
  const known = new Map(resources.map(({ path, fields }) => [path, fields.map(([name]) => name)]))
  const options = ['limit', 'page', 'offset', 'order', 'q', 'locale', 'delay', 'flakyRate', 'skip_cache', 'count']
  let checked = 0
  for (const text of Object.values(texts)) {
    for (const [url] of text.matchAll(/https:\/\/api\.lemock\.dev\/[^\s"'`]+/g)) {
      const [path, query = ''] = url.slice(API.length).split('?')
      const resource = `/${path.split('/')[1]}`
      if (resource === '/t') continue
      assert.ok(known.has(resource), `${url}: no such resource`)
      for (const part of query.replace(/\$\{.*/, '').split('&').filter(Boolean)) {
        const [name, value] = part.split(/~|[!<>]?=|[<>]/)
        const used = name === 'fields' || name === 'search_fields' ? value.split(',') : name === 'sort' ? [value] : options.includes(name) ? [] : [name]
        for (const field of used) assert.ok(known.get(resource).includes(field), `${url}: no field ${field}`)
      }
      checked++
    }
  }
  assert.ok(checked > 20)
})

test('both files list every resource, and the full one every field', () => {
  for (const { path, fields } of resources) {
    for (const [name, text] of Object.entries(texts)) assert.match(text, new RegExp(`\\b${path.slice(1)}\\b`), `${path} missing from ${name}`)
    assert.ok(texts.full.includes(fields.map(([name, type]) => `${name}: ${type}`).join(', ')), `${path} fields`)
  }
  assert.equal(OPERATORS.length, 7)
  for (const text of Object.values(texts)) assert.doesNotMatch(text, /undefined|\[object|X-Role|Idempotency/)
})
