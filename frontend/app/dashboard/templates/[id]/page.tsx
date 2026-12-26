'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import { parseSchema, useKeyHints } from '@/app/templates/[id]/TemplateDetailClient'
import { useAuthContext } from '@/components/AuthProvider'
import { OrderTicket } from '@/components/bistro/OrderTicket'
import { Icon } from '@/components/bistro/Icon'
import { PenInput } from '@/components/bistro/fields'
import { SchemaEditor, schemaProblem } from '@/components/bistro/SchemaEditor'
import { Choice, CopyButton, Field, Problem } from '@/components/bistro/ui'
import { getTemplate, updateTemplate } from '@/lib/lemock-api'
import type { LeMockTemplate } from '@/types/lemock'

export default function EditTemplatePage() {
  const { token } = useAuthContext()
  const { id } = useParams<{ id: string }>()
  const keyHints = useKeyHints()
  const [saved, setSaved] = useState<LeMockTemplate | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [visibility, setVisibility] = useState<'private' | 'public'>('private')
  const [schema, setSchema] = useState('')
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!token) return
    getTemplate(token, id)
      .then((template) => {
        setSaved(template)
        setName(template.name)
        setDescription(template.description ?? '')
        setVisibility(template.visibility)
        const parsed = parseSchema(template.schema_json)
        setSchema(Object.keys(parsed).length ? JSON.stringify(parsed, null, 2) : template.schema_json)
      })
      .catch((error) => setError(`This template didn’t load: ${error.message}`))
  }, [token, id])

  async function save(event: FormEvent) {
    event.preventDefault()
    if (!token || !saved) return
    const problem = !name.trim() ? 'Give the template a name.' : schemaProblem(schema)
    setError(problem)
    if (problem) return
    setState('saving')
    try {
      setSaved(await updateTemplate(token, saved.id, { name: name.trim(), description, visibility, schema_json: schema }))
      setState('saved')
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Your changes weren’t saved. Try again.')
      setState('idle')
    }
  }

  const edit = <T,>(set: (value: T) => void) => (value: T) => {
    set(value)
    setState('idle')
  }

  if (!saved) return error ? <><Problem>{error}</Problem><Link href="/dashboard/templates" className="link mt-6 inline-block">Back to your templates</Link></> : <p role="status" className="text-xl">Fetching the template</p>

  const url = `https://api.lemock.dev/t/${saved.id}`
  return (
    <>
      <form onSubmit={save} noValidate>
        <h1 className="break-words text-6xl sm:text-7xl">{saved.name}</h1>
        <p className="mt-5 flex flex-wrap items-baseline gap-x-5 gap-y-1"><span className="break-all font-mono">{url}</span><CopyButton text={url} label="Copy URL" /></p>
        <div className="mt-10 grid gap-12 border-t-[3px] border-ink pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
          <div className="space-y-7">
            <Field label="Name"><PenInput className="w-full text-2xl" value={name} onChange={(e) => edit(setName)(e.target.value)} /></Field>
            <Field label="Description (optional)"><PenInput className="w-full" value={description} onChange={(e) => edit(setDescription)(e.target.value)} /></Field>
            <Choice legend="Who can order it?" icon="kitchen" icons={{ private: 'key', public: 'people' }} name="visibility" options={['private', 'public'] as const} value={visibility} onChange={edit(setVisibility)} />
            <p>{visibility === 'private' ? 'Only you, with one of your mk_ keys.' : 'Anyone with a mak_ key. It’s listed on the menu under Guest chefs.'}</p>
          </div>
          <SchemaEditor value={schema} onChange={edit(setSchema)} />
        </div>
        {error && <div className="mt-8"><Problem>{error}</Problem></div>}
        <div className="mt-8 flex items-center gap-6">
          <button type="submit" disabled={state === 'saving'} className="btn text-lg"><Icon name="tick" />{state === 'saving' ? 'Saving' : 'Save changes'}</button>
          <span role="status" className="text-lg font-bold text-ok">{state === 'saved' && 'Saved'}</span>
        </div>
      </form>

      <div className="mt-16 border-[3px] border-ink">
        <OrderTicket
          needsKey
          keyHints={keyHints}
          base={`/t/${saved.id}`}
          fields={Object.keys(parseSchema(saved.schema_json).properties ?? {})}
          intro={<><h2 className="flex items-center gap-4 text-5xl sm:text-6xl"><Icon name="bell" className="h-12 w-12 sm:h-14 sm:w-14" />Try it</h2><p className="mt-4 max-w-md text-xl leading-snug">This orders the version you last saved.</p></>}
        />
      </div>
    </>
  )
}
