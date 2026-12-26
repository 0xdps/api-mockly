'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useAuthContext } from '@/components/AuthProvider'
import { Icon } from '@/components/bistro/Icon'
import { Problem } from '@/components/bistro/ui'
import { Waiter } from '@/components/bistro/Waiter'
import { listAPIKeys, listMyTemplates } from '@/lib/lemock-api'
import type { LeMockAPIKey, LeMockTemplate } from '@/types/lemock'

export default function DashboardPage() {
  const { token, user } = useAuthContext()
  const [templates, setTemplates] = useState<LeMockTemplate[] | null>(null)
  const [keys, setKeys] = useState<LeMockAPIKey[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!token) return
    listMyTemplates(token).then(({ templates }) => setTemplates(templates)).catch((error) => setError(error.message))
    listAPIKeys(token).then(({ keys }) => setKeys(keys.filter(({ status }) => status === 'active'))).catch((error) => setError(error.message))
  }, [token])

  const firstName = user?.name?.split(' ')[0]
  return (
    <>
      <div className="grid items-end gap-6 md:grid-cols-[1.5fr_1fr]">
        <div className="pb-8">
          <h1 className="text-6xl sm:text-7xl">{firstName ? `Welcome back, ${firstName}` : 'Welcome back'}</h1>
          <p className="mt-5 max-w-md text-xl leading-snug">Your own schemas, served by the same waiter.</p>
          <Link href="/dashboard/templates/new" className="btn mt-7 text-lg"><Icon name="plus" />New template</Link>
        </div>
        <div className="mx-auto hidden w-72 md:block"><Waiter dish="plain" covered={templates === null} walking={false} /></div>
      </div>
      {error && <div className="mb-8"><Problem>{`Something didn’t load: ${error}. Reload the page to try again.`}</Problem></div>}

      <div className="grid gap-10 border-t-[3px] border-ink pt-10 lg:grid-cols-2 lg:gap-16">
        <section>
          <h2 className="flex items-center gap-3 text-4xl"><Icon name="card" className="h-9 w-9" />Templates</h2>
          <p className="mt-2 text-lg">{templates ? `${templates.length} of 10 used` : 'Counting'}</p>
          <ul className="mt-5">
            {templates?.slice(0, 5).map((template) => (
              <li key={template.id} className="border-b-2 border-ink/20">
                <Link href={`/dashboard/templates/${template.id}`} className="flex items-baseline justify-between gap-4 py-3 text-lg underline-offset-4 hover:underline">
                  <span className="truncate font-bold">{template.name}</span>
                  <span>{template.visibility}</span>
                </Link>
              </li>
            ))}
          </ul>
          {templates?.length === 0 && <p className="mt-3 text-lg">Nothing here yet. Write a schema, or start from something on the menu.</p>}
          {!!templates?.length && <Link href="/dashboard/templates" className="link mt-5 inline-block">See all your templates</Link>}
        </section>
        <section>
          <h2 className="flex items-center gap-3 text-4xl"><Icon name="key" className="h-9 w-9" />API keys</h2>
          <p className="mt-2 text-lg">{keys ? (keys.length === 1 ? '1 active key' : `${keys.length} active keys`) : 'Counting'}</p>
          <p className="mt-5 text-lg leading-snug">You need a key to order from a template, or to send POST, PUT and DELETE.</p>
          <Link href="/dashboard/api-keys" className="link mt-5 inline-block">{keys?.length === 0 ? 'Make your first key' : 'Manage your keys'}</Link>
        </section>
      </div>
    </>
  )
}
