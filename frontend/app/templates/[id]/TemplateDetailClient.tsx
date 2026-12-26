'use client'

import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useAuthContext } from '@/components/AuthProvider'
import { Icon } from '@/components/bistro/Icon'
import { OrderTicket } from '@/components/bistro/OrderTicket'
import { Recipe } from '@/components/bistro/Recipe'
import { getPublicTemplate, listAPIKeys } from '@/lib/lemock-api'
import type { LeMockTemplate } from '@/types/lemock'

export function parseSchema(json: string): { properties?: Record<string, object>; required?: string[] } {
  try {
    return JSON.parse(json) ?? {}
  } catch {
    return {}
  }
}

/** The first characters of the visitor's own keys, to help them pick the right one. */
export function useKeyHints() {
  const { token } = useAuthContext()
  const [hints, setHints] = useState<string[]>([])
  useEffect(() => {
    if (!token) return
    listAPIKeys(token)
      .then(({ keys }) => setHints(keys.filter(({ status }) => status === 'active').map(({ key_prefix }) => key_prefix)))
      .catch(() => {}) // only a hint
  }, [token])
  return hints
}

export function TemplateDetailClient({ id }: { id: string }) {
  const router = useRouter()
  const { user } = useAuthContext()
  const keyHints = useKeyHints()
  const [template, setTemplate] = useState<LeMockTemplate | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getPublicTemplate(id)
      .then(({ template }) => (template.is_featured ? router.replace(`/resources/${template.slug}`) : setTemplate(template)))
      .catch((error) => setError(error.message))
  }, [id, router])

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20">
        <h1 className="text-5xl sm:text-6xl">This template isn’t available</h1>
        <p className="mt-5 text-xl">It may be private, or its owner has removed it.</p>
        <Link href="/templates" className="btn mt-8"><Icon name="menu" />Back to the menu</Link>
      </div>
    )
  }
  if (!template) return <p role="status" className="mx-auto max-w-6xl px-4 py-20 text-xl">Fetching the template</p>

  const schema = parseSchema(template.schema_json)
  return (
    <>
      <OrderTicket
        needsKey
        keyHints={keyHints}
        base={`/t/${template.id}`}
        fields={Object.keys(schema.properties ?? {})}
        intro={
          <>
            <h1 className="break-words text-6xl sm:text-7xl">{template.name}</h1>
            {template.description && <p className="mt-5 max-w-lg text-xl leading-snug">{template.description}</p>}
            <p className="mt-4 max-w-lg text-lg">
              A shared template. You need an API key to order it.{' '}
              <Link href={user ? '/dashboard/api-keys' : '/login'} className="link inline-flex items-center gap-1.5"><Icon name="key" />{user ? 'Find your keys' : 'Get a free key'}</Link>
            </p>
          </>
        }
      />
      <Recipe schema={schema} />
    </>
  )
}
