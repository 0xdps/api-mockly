'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useAuthContext } from '@/components/AuthProvider'
import { Icon } from '@/components/bistro/Icon'
import { CopyButton, Problem } from '@/components/bistro/ui'
import { deleteTemplate, listMyTemplates } from '@/lib/lemock-api'
import type { LeMockTemplate } from '@/types/lemock'

export default function TemplatesPage() {
  const { token } = useAuthContext()
  const [templates, setTemplates] = useState<LeMockTemplate[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!token) return
    listMyTemplates(token).then(({ templates }) => setTemplates(templates)).catch((error) => setError(`Your templates didn’t load: ${error.message}`))
  }, [token])

  async function remove(template: LeMockTemplate) {
    if (!token || !window.confirm(`Delete “${template.name}”? Its URL stops working straight away, and it can’t be undone.`)) return
    setError('')
    try {
      await deleteTemplate(token, template.id)
      setTemplates((templates) => templates?.filter(({ id }) => id !== template.id) ?? null)
    } catch (error) {
      setError(`“${template.name}” wasn’t deleted: ${error instanceof Error ? error.message : 'try again'}`)
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-6xl sm:text-7xl">Templates</h1>
          <p className="mt-4 text-xl">{templates ? `${templates.length} of 10 used` : 'Fetching your templates'}</p>
        </div>
        <Link href="/dashboard/templates/new" className="btn text-lg"><Icon name="plus" />New template</Link>
      </div>
      {error && <div className="mt-8"><Problem>{error}</Problem></div>}
      {templates?.length === 0 && (
        <p className="mt-10 max-w-xl border-t-[3px] border-ink pt-8 text-xl leading-snug">You haven’t saved any yet. A template is your own JSON Schema with its own URL.</p>
      )}
      <ul className="mt-10 border-t-[3px] border-ink">
        {templates?.map((template) => (
          <li key={template.id} className="grid gap-x-8 gap-y-3 border-b-2 border-ink/20 py-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
            <div className="min-w-0">
              <p className="truncate text-2xl font-extrabold tracking-tight">{template.name}</p>
              <p className="mt-1 break-all"><span className="capitalize">{template.visibility}</span>, <span className="font-mono text-sm">https://api.lemock.dev/t/{template.id}</span></p>
            </div>
            <div className="flex gap-6">
              <CopyButton text={`https://api.lemock.dev/t/${template.id}`} label="Copy URL" />
              <Link href={`/dashboard/templates/${template.id}`} className="link flex items-center gap-1.5"><Icon name="pencil" className="h-[1.1em] w-[1.1em]" />Edit or try</Link>
              <button type="button" className="link flex items-center gap-1.5" onClick={() => remove(template)}><Icon name="bin" className="h-[1.1em] w-[1.1em]" />Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
