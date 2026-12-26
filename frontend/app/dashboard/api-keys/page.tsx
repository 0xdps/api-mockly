'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useAuthContext } from '@/components/AuthProvider'
import { PenInput } from '@/components/bistro/fields'
import { Icon } from '@/components/bistro/Icon'
import { CopyButton, Field, Problem } from '@/components/bistro/ui'
import { createAPIKey, listAPIKeys, regenerateAccessKey, revokeAPIKey } from '@/lib/lemock-api'
import type { LeMockAPIKey } from '@/types/lemock'

function NewKey({ value, onDone }: { value: string; onDone: () => void }) {
  return (
    <div role="alert" className="mt-6 border-[3px] border-ink bg-ticket p-5">
      <p className="text-lg font-bold">Copy this key now. It won’t be shown again.</p>
      <p className="mt-3 break-all font-mono">{value}</p>
      <p className="mt-4 flex gap-6"><CopyButton text={value} label="Copy key" /><button type="button" className="link" onClick={onDone}>I’ve saved it</button></p>
    </div>
  )
}

export default function APIKeysPage() {
  const { token } = useAuthContext()
  // null until loaded. Making a shared key revokes the current one, so nothing is offered before then.
  const [keys, setKeys] = useState<LeMockAPIKey[] | null>(null)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [newKey, setNewKey] = useState<{ type: 'personal' | 'access'; value: string } | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!token) return
    const { keys } = await listAPIKeys(token)
    setKeys(keys.filter(({ status }) => status === 'active'))
  }, [token])

  /** Runs one change, then reloads the list. Says what went wrong if it fails. */
  const attempt = useCallback(async (failure: string, change?: () => Promise<void>) => {
    setBusy(true)
    setError('')
    try {
      await change?.()
      await load()
    } catch (error) {
      setError(`${failure}: ${error instanceof Error ? error.message : 'try again'}`)
    } finally {
      setBusy(false)
    }
  }, [load])

  useEffect(() => { attempt('Your keys didn’t load') }, [attempt])

  function create(event: FormEvent) {
    event.preventDefault()
    if (!token || !name.trim()) return
    attempt('The key wasn’t created', async () => {
      const { raw_key } = await createAPIKey(token, name.trim())
      setNewKey({ type: 'personal', value: raw_key })
      setName('')
    })
  }

  function revoke(key: LeMockAPIKey) {
    if (!token || !window.confirm(`Revoke “${key.name}”? Anything using it stops working straight away, and it can’t be undone.`)) return
    attempt('The key wasn’t revoked', () => revokeAPIKey(token, key.id))
  }

  function replaceShared(exists: boolean) {
    if (!token || (exists && !window.confirm('Replace your shared key? The current one stops working straight away for everyone using it.'))) return
    attempt('The shared key wasn’t changed', async () => {
      const { raw_key } = await regenerateAccessKey(token)
      setNewKey({ type: 'access', value: raw_key })
    })
  }

  const personal = keys?.filter(({ type }) => type === 'personal') ?? []
  const shared = keys?.find(({ type }) => type === 'access')
  return (
    <>
      <h1 className="text-6xl sm:text-7xl">API keys</h1>
      {error && <div className="mt-8"><Problem>{error}</Problem></div>}
      <div className="mt-10 grid gap-14 border-t-[3px] border-ink pt-10 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <h2 className="flex items-center gap-3 text-4xl"><Icon name="key" className="h-9 w-9" />Your own</h2>
          <p className="mt-3 max-w-lg text-lg leading-snug">For your templates, private or public, and for POST, PUT and DELETE. They start with <span className="font-mono">mk_</span>. Keep them secret.</p>
          <form onSubmit={create} className="mt-7 flex flex-wrap items-end gap-5">
            <Field label="Name for a new key" className="min-w-52 flex-1"><PenInput className="w-full" value={name} onChange={(e) => setName(e.target.value)} placeholder="my laptop" /></Field>
            <button type="submit" className="btn" disabled={busy || !keys || !name.trim()}><Icon name="plus" />Make a key</button>
          </form>
          {newKey?.type === 'personal' && <NewKey value={newKey.value} onDone={() => setNewKey(null)} />}
          <ul className="mt-8 border-t-[3px] border-ink">
            {personal.map((key) => (
              <li key={key.id} className="flex items-baseline justify-between gap-6 border-b-2 border-ink/20 py-4">
                <span className="min-w-0"><span className="block truncate text-xl font-extrabold tracking-tight">{key.name}</span><span className="font-mono text-sm">{key.key_prefix}…</span></span>
                <button type="button" className="link flex shrink-0 items-center gap-1.5" disabled={busy} onClick={() => revoke(key)}><Icon name="bin" className="h-[1.1em] w-[1.1em]" />Revoke</button>
              </li>
            ))}
          </ul>
          <p role="status" className="mt-4 text-lg">{!keys ? (error ? '' : 'Fetching your keys') : personal.length === 0 ? 'You don’t have one yet. Name it above to make your first.' : ''}</p>
        </section>
        <section className="self-start border-[3px] border-ink bg-panel p-6">
          <h2 className="flex items-center gap-3 text-4xl"><Icon name="people" className="h-9 w-9" />To share</h2>
          <p className="mt-3 text-lg leading-snug">One key you can give to people who use your public templates. It starts with <span className="font-mono">mak_</span> and can’t change anything.</p>
          {newKey?.type === 'access' && <NewKey value={newKey.value} onDone={() => setNewKey(null)} />}
          {keys && (
            <>
              {shared && <p className="mt-6 font-mono">{shared.key_prefix}…</p>}
              <button type="button" className="btn mt-6 bg-panel" disabled={busy} onClick={() => replaceShared(!!shared)}>{shared ? 'Replace it' : 'Make the shared key'}</button>
            </>
          )}
        </section>
      </div>
    </>
  )
}
