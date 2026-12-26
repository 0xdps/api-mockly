'use client'

import Link from 'next/link'
import { Icon } from './Icon'
import { Field } from './ui'

// Names the API understands. Anything else falls back to a random sentence.
const GENERATORS = [
  ['random_int', 'a whole number, from x-generator-params min to max'], ['uuid', 'a unique ID'], ['name', 'a full name'], ['email', 'an email address'],
  ['phone', 'a phone number'], ['city', 'a city'], ['country', 'a country'], ['company', 'a company name'], ['price', 'an amount from 10 to 1,000'],
  ['bool', 'true or false'], ['past_date', 'a date and time that has been'], ['future_date', 'a date and time still to come'],
  ['sentence', 'one sentence'], ['paragraph', 'a few sentences'], ['image_url', 'a link to a photo'], ['status', 'a word like active'],
]

export const EXAMPLE_SCHEMA = JSON.stringify({
  type: 'object',
  properties: {
    id: { type: 'integer', 'x-generator': 'random_int' },
    name: { type: 'string', 'x-generator': 'name' },
    email: { type: 'string', 'x-generator': 'email' },
    created_at: { type: 'string', 'x-generator': 'past_date' },
  },
}, null, 2)

export function schemaProblem(text: string) {
  try {
    const schema = JSON.parse(text)
    if (schema?.type !== 'object') return 'The schema needs "type": "object" at the top.'
    if (!schema?.properties || Object.keys(schema.properties).length === 0) return 'The schema needs at least one field under "properties".'
  } catch {
    return 'The schema isn’t valid JSON. Look for a missing comma or quote.'
  }
  return ''
}

export function SchemaEditor({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const problem = schemaProblem(value)
  const schema = problem ? null : JSON.parse(value)
  const fields = Object.keys(schema?.properties ?? {}).length
  const tidy = schema && JSON.stringify(schema, null, 2)
  return (
    <div>
      <Field label="JSON Schema">
        <textarea className="ruled mt-2 w-full resize-y border-[3px] border-ink p-4 font-mono text-sm leading-6" rows={20} spellCheck={false} value={value} onChange={(e) => onChange(e.target.value)} />
      </Field>
      <div className="mt-2 flex items-baseline justify-between gap-6">
        <p role="status" className={problem ? '' : 'font-bold text-ok'}>{problem || `Looks good: ${fields} ${fields === 1 ? 'field' : 'fields'}`}</p>
        {!problem && tidy !== value && <button type="button" className="link flex shrink-0 items-center gap-1.5" onClick={() => onChange(tidy)}><Icon name="braces" className="h-[1.1em] w-[1.1em]" />Tidy up</button>}
      </div>
      <details className="mt-4">
        <summary className="link w-fit">What can x-generator be?</summary>
        <p className="mt-4">The most useful ones. <Link href="/docs#generators" className="link">See all of them</Link></p>
        <dl className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2">
          {GENERATORS.map(([name, meaning]) => <div key={name}><dt className="inline font-mono text-sm font-medium">{name}</dt>{' '}<dd className="inline text-base">{meaning}</dd></div>)}
        </dl>
      </details>
    </div>
  )
}
