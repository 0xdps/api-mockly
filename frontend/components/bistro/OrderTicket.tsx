'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { captureAnalyticsEvent } from '@/lib/analytics'
import { NEW_ORDER, orderPath, snippets, type Order } from '@/lib/order'
import { NumberInput, PenInput } from './fields'
import { Icon } from './Icon'
import { Select } from './Select'
import { Table } from './Table'
import { Choice, Code, Field, Hold, PenRing, Problem, Row, word } from './ui'
import { send, useWaiter } from './useWaiter'

const LANGUAGES = [
  ['', 'English'], ['ar-SA', 'Arabic (Saudi Arabia)'], ['pt-BR', 'Brazilian Portuguese'], ['en-GB', 'British English'], ['zh-CN', 'Chinese'], ['fr-FR', 'French'],
  ['de-DE', 'German'], ['en-IN', 'Indian English'], ['ja-JP', 'Japanese'], ['ko-KR', 'Korean'], ['es-ES', 'Spanish'],
].map(([value, label]) => ({ value, label }))

interface OrderTicketProps {
  base: string // "/products" or "/t/{id}"
  fields: string[]
  intro: ReactNode
  /** Saved templates are only served to someone with an API key. */
  keyHints?: string[]
  needsKey?: boolean
  /** Adds request headers, for trying out tenants and tracing. */
  withHeaders?: boolean
  /** Extra rows at the top of the ticket. */
  children?: ReactNode
  /** Prefix for the started, completed and failed analytics events. */
  event?: string
}

/** Everything the API can do to one resource, on one order pad. */
export function OrderTicket({ base, fields, intro, needsKey = false, keyHints = [], withHeaders = false, children, event }: OrderTicketProps) {
  const waiter = useWaiter()
  const { serve } = waiter
  const [order, setOrder] = useState<Order>(NEW_ORDER)
  const [key, setKey] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [tenant, setTenant] = useState('')
  const [trace, setTrace] = useState('')
  const [problem, setProblem] = useState('')

  const change = (part: Partial<Order>) => setOrder((order) => ({ ...order, ...part }))
  const path = orderPath(base, order, fields)
  const url = `https://api.lemock.dev${path}`
  const headers = useMemo(() => ({
    ...(needsKey && key.trim() ? { 'X-API-Key': key.trim() } : {}),
    ...(tenant.trim() ? { 'X-Tenant-ID': tenant.trim() } : {}),
    ...(trace.trim() ? { 'X-Request-ID': trace.trim() } : {}),
  }), [needsKey, key, tenant, trace])

  async function place(onFoot = true) {
    if (needsKey && !key.trim()) {
      setProblem('Add an API key first. This template is only served to someone with one.')
      return
    }
    setProblem('')
    if (event) captureAnalyticsEvent(`${event}_started`, { resource: base, delay: order.delay, flakyRate: order.failures, limit: order.limit })
    const reply = await serve((signal) => send(path, { signal, headers }), onFoot)
    if (event && reply) captureAnalyticsEvent(`${event}_${reply.status >= 200 && reply.status < 400 ? 'completed' : 'failed'}`, { resource: base, status: reply.status })
  }

  // A plain first order is already waiting, and again when the resource changes.
  useEffect(() => {
    setOrder(NEW_ORDER)
    if (!needsKey) serve((signal) => send(orderPath(base, NEW_ORDER, []), { signal }), false)
  }, [base, needsKey, serve])

  return (
    <>
      <Table
        waiter={waiter}
        intro={intro}
        onSubmit={() => place()}
        order={
          <>
            {children}
            {needsKey && (
              <Row legend="Who’s ordering?" icon="key">
                <Field label="API key" className="w-full max-w-sm">
                  <PenInput className="w-full font-mono" type={showKey ? 'text' : 'password'} value={key} onChange={(e) => setKey(e.target.value)} placeholder="mk_ or mak_" autoComplete="off" spellCheck={false} />
                </Field>
                <button type="button" className="link flex items-center gap-1.5" onClick={() => setShowKey(!showKey)}><Icon name="eye" />{showKey ? 'Hide key' : 'Show key'}</button>
                {keyHints.length > 0 && <p className="w-full text-sm">Your keys start with {keyHints.join(', ')}</p>}
              </Row>
            )}
            <Choice legend="What would you like?" icon="cloche" name="what" options={['a list', 'one record', 'the recipe']} value={order.what} onChange={(what) => change({ what })} />

            {order.what === 'one record' && (
              <Row legend="Which one?" icon="search">
                <Field label="Record ID"><PenInput className="w-28" inputMode="numeric" value={order.id} onChange={(e) => change({ id: e.target.value })} /></Field>
              </Row>
            )}

            {order.what === 'a list' && (
              <Row legend="How much?" icon="cup">
                <NumberInput label="Records" value={order.limit} min={1} max={100} step={10} onChange={(limit) => change({ limit })} />
                <NumberInput label="Page" value={order.page} min={1} max={100} onChange={(page) => change({ page })} />
                <Field label="Search for" className="min-w-40 flex-1"><PenInput className="w-full" value={order.q} onChange={(e) => change({ q: e.target.value })} placeholder="anything" /></Field>
                {fields.length > 0 && (
                  <Select
                    label="Sort by"
                    className="min-w-40"
                    value={order.sort}
                    options={[{ value: '', label: 'nothing' }, ...fields.map((field) => ({ value: field, label: field }))]}
                    onChange={(sort) => change({ sort })}
                  />
                )}
                {order.sort && <Tick label="highest first" checked={order.descending} onChange={(descending) => change({ descending })} />}
              </Row>
            )}

            {order.what !== 'the recipe' && (
              <>
                {fields.length > 0 && <Hold legend="Hold anything? Cross it out" icon="scissors" options={fields} held={order.held} onChange={(held) => change({ held })} />}
                <Row legend="How would you like it?" icon="middleware">
                  <NumberInput label="Late by (ms)" value={order.delay} min={0} max={30000} step={500} onChange={(delay) => change({ delay })} />
                  <NumberInput label="Burnt (% of the time)" value={order.failures} min={0} max={100} step={10} onChange={(failures) => change({ failures })} />
                  <Select label="Language" className="w-60" value={order.locale} options={LANGUAGES} onChange={(locale) => change({ locale })} />
                  <Tick label="different every time" checked={order.fresh} onChange={(fresh) => change({ fresh })} />
                </Row>
              </>
            )}

            {withHeaders && (
              <Row legend="Any headers?" icon="tag">
                <Field label="X-Tenant-ID"><PenInput className="w-44 font-mono text-base" value={tenant} onChange={(e) => setTenant(e.target.value)} placeholder="tenant-a" /></Field>
                <Field label="X-Request-ID"><PenInput className="w-44 font-mono text-base" value={trace} onChange={(e) => setTrace(e.target.value)} placeholder="made for you" /></Field>
              </Row>
            )}

            {problem && <div className="mt-6"><Problem>{problem}</Problem></div>}
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
              <button type="submit" className="btn text-lg"><Icon name="bell" className="h-6 w-6" />Place order</button>
              <p className="min-w-0 flex-1 basis-60 break-all font-mono text-sm">GET {url}</p>
            </div>
          </>
        }
      />
      <TakeHome url={url} apiKey={needsKey ? 'YOUR_API_KEY' : undefined} />
    </>
  )
}

export function Tick({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className={`${word} pb-1 text-lg`}>
      <input type="checkbox" className="sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
      {checked && <PenRing />}
    </label>
  )
}

function TakeHome({ url, apiKey }: { url: string; apiKey?: string }) {
  const code = snippets(url, apiKey)
  const [language, setLanguage] = useState('curl')
  return (
    <section className="mx-auto max-w-6xl px-4 py-16">
      <h2 className="flex items-center gap-4 text-4xl sm:text-5xl"><Icon name="commerce" className="h-10 w-10 sm:h-12 sm:w-12" />Take it home</h2>
      <p className="mt-3 text-lg">The same order as code. It changes with the ticket.</p>
      <div className="mt-6">
        <Choice legend="Language" icon="braces" name="language" options={Object.keys(code)} value={language} onChange={setLanguage} />
      </div>
      <div className="mt-6"><Code code={code[language]} label={language} /></div>
    </section>
  )
}
