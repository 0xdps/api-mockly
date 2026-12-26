'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { useAuthContext } from '@/components/AuthProvider'
import { EXAMPLE_SCHEMA, SchemaEditor, schemaProblem } from '@/components/bistro/SchemaEditor'
import { Icon } from '@/components/bistro/Icon'
import { PenInput } from '@/components/bistro/fields'
import { Select } from '@/components/bistro/Select'
import { Choice, Field, Problem } from '@/components/bistro/ui'
import { createTemplate } from '@/lib/lemock-api'

const toSlug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)

export function NewTemplate({ menu }: { menu: { name: string; path: string; schema: string }[] }) {
  const { token } = useAuthContext()
  const router = useRouter()
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugEdited, setSlugEdited] = useState(false)
  const [description, setDescription] = useState('')
  const [visibility, setVisibility] = useState<'private' | 'public'>('private')
  const [base, setBase] = useState('')
  const [schema, setSchema] = useState(EXAMPLE_SCHEMA)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function startFrom(next: string) {
    setBase(next)
    setSchema(menu.find(({ name }) => name === next)?.schema ?? EXAMPLE_SCHEMA)
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!token) return
    const problem = !name.trim() ? 'Give the template a name.' : !toSlug(slug) ? 'The short name needs at least one letter or number.' : schemaProblem(schema)
    setError(problem)
    if (problem) return

    setSaving(true)
    try {
      const template = await createTemplate(token, {
        name: name.trim(), slug: toSlug(slug), description, visibility, schema_json: schema,
        type: base ? 'fork' : 'custom', base_schema: base ? menu.find(({ name }) => name === base)?.path.slice(1) : undefined,
      })
      router.push(`/dashboard/templates/${template.id}`)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'The template wasn’t saved. Try again.')
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} noValidate>
      <h1 className="text-6xl sm:text-7xl">New template</h1>
      <p className="mt-4 max-w-xl text-xl leading-snug">Describe your data once. You get a URL that serves 100 records of it.</p>
      <div className="mt-10 grid gap-12 border-t-[3px] border-ink pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="space-y-7">
          <Field label="Name">
            <PenInput className="w-full text-2xl" value={name} onChange={(e) => { setName(e.target.value); if (!slugEdited) setSlug(toSlug(e.target.value)) }} placeholder="Loyal customers" />
          </Field>
          <Field label="Short name, with letters, numbers and hyphens">
            <PenInput className="w-full font-mono" value={slug} onChange={(e) => { setSlug(e.target.value.toLowerCase()); setSlugEdited(true) }} onBlur={() => setSlug(toSlug(slug))} placeholder="loyal-customers" />
          </Field>
          <Field label="Description (optional)"><PenInput className="w-full" value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
          <Choice legend="Who can order it?" icon="kitchen" icons={{ private: 'key', public: 'people' }} name="visibility" options={['private', 'public'] as const} value={visibility} onChange={setVisibility} />
          <p>{visibility === 'private' ? 'Only you, with one of your mk_ keys.' : 'Anyone with a mak_ key. It’s listed on the menu under Guest chefs.'}</p>
          <Select label="Start from" value={base} options={[{ value: '', label: 'a small example' }, ...menu.map(({ name, path }) => ({ value: name, label: path }))]} onChange={startFrom} />
        </div>
        <SchemaEditor value={schema} onChange={setSchema} />
      </div>
      {error && <div className="mt-8"><Problem>{error}</Problem></div>}
      <button type="submit" disabled={saving} className="btn mt-8 text-lg"><Icon name="tick" />{saving ? 'Saving' : 'Save template'}</button>
    </form>
  )
}
