'use client'

import { useState } from 'react'
import { PenInput } from '@/components/bistro/fields'
import { Icon } from '@/components/bistro/Icon'
import { Table } from '@/components/bistro/Table'
import { Choice, Field, Row } from '@/components/bistro/ui'
import { send, useWaiter } from '@/components/bistro/useWaiter'
import { captureAnalyticsEvent } from '@/lib/analytics'
import { ToolIntro } from './ToolIntro'

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const
const BODIES = { JSON: 'application/json', 'form fields': 'application/x-www-form-urlencoded', 'multipart form': 'multipart/form-data' } as const
type BodyKind = keyof typeof BODIES

/** Splits "name: value" lines at the first separator, skipping lines without one. */
function pairs(text: string, separator: string): [string, string][] {
  return text.split('\n').flatMap((line): [string, string][] => {
    const at = line.indexOf(separator)
    return at > 0 ? [[line.slice(0, at).trim(), line.slice(at + 1).trim()]] : []
  })
}

export function EchoTool() {
  const waiter = useWaiter()
  const [method, setMethod] = useState<(typeof METHODS)[number]>('POST')
  const [query, setQuery] = useState('table=8080')
  const [headerLines, setHeaderLines] = useState('')
  const [kind, setKind] = useState<BodyKind>('JSON')
  const [json, setJson] = useState('{\n  "message": "Hello, kitchen"\n}')
  const [form, setForm] = useState('message=Hello, kitchen')

  const hasBody = method === 'POST' || method === 'PUT' || method === 'PATCH'
  const search = new URLSearchParams(query.replace(/^\?/, '')).toString()
  const path = `/echo${search ? `?${search}` : ''}`

  async function place() {
    const headers = Object.fromEntries(pairs(headerLines, ':'))
    let body: BodyInit | undefined
    if (hasBody && kind === 'multipart form') {
      const fields = new FormData()
      pairs(form, '=').forEach(([name, value]) => fields.append(name, value))
      body = fields // the browser adds the content type and its boundary
    } else if (hasBody) {
      headers['Content-Type'] = BODIES[kind]
      body = kind === 'JSON' ? json : new URLSearchParams(pairs(form, '=')).toString()
    }

    captureAnalyticsEvent('echo_request_started', { method, contentType: BODIES[kind], hasBody })
    const reply = await waiter.serve((signal) => send(path, { method, headers, body, signal }))
    if (reply) captureAnalyticsEvent(reply.status === 200 ? 'echo_request_completed' : 'echo_request_failed', { method, status: reply.status })
  }

  return (
    <Table
      waiter={waiter}
      onSubmit={place}
      intro={<ToolIntro title="Repeat after me">Echo sends back exactly what it received: method, query, headers and body. Use it to see what your client really sends.</ToolIntro>}
      order={
        <>
          <Choice legend="Method" icon="signpost" name="method" options={METHODS} value={method} onChange={setMethod} />
          <Row legend="Extras" icon="tag">
            <Field label="Query" className="w-full"><PenInput className="w-full font-mono text-base" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="name=value&other=2" /></Field>
            <Field label="Headers, one per line" className="w-full"><textarea className="input min-h-16 w-full font-mono text-base" rows={2} value={headerLines} onChange={(e) => setHeaderLines(e.target.value)} placeholder="X-Request-ID: abc-123" /></Field>
          </Row>
          {hasBody && (
            <>
              <Choice legend="Body" icon="braces" name="body" options={Object.keys(BODIES) as BodyKind[]} value={kind} onChange={setKind} />
              <Field label={kind === 'JSON' ? 'JSON body' : 'Fields, one name=value per line'} className="mt-4">
                <textarea
                  className="input w-full font-mono text-base"
                  rows={4}
                  spellCheck={false}
                  value={kind === 'JSON' ? json : form}
                  onChange={(e) => (kind === 'JSON' ? setJson : setForm)(e.target.value)}
                />
              </Field>
            </>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
            <button type="submit" className="btn text-lg"><Icon name="bell" className="h-6 w-6" />Send it</button>
            <p className="min-w-0 break-all font-mono text-sm">{method} https://api.lemock.dev{path}</p>
          </div>
        </>
      }
    />
  )
}
