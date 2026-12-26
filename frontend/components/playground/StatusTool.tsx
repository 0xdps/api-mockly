'use client'

import { useState } from 'react'
import { NumberInput } from '@/components/bistro/fields'
import { Icon } from '@/components/bistro/Icon'
import { Table } from '@/components/bistro/Table'
import { PenRing, Row, word } from '@/components/bistro/ui'
import { send, useWaiter } from '@/components/bistro/useWaiter'
import { captureAnalyticsEvent } from '@/lib/analytics'
import type { IconName } from '@/lib/icons'
import { ToolIntro } from './ToolIntro'

const CODES: Record<string, Record<number, string>> = {
  'It worked': { 200: 'OK', 201: 'Created', 202: 'Accepted', 204: 'No Content' },
  'It moved': { 301: 'Moved Permanently', 302: 'Found', 304: 'Not Modified' },
  'You got it wrong': { 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 409: 'Conflict', 418: 'I’m a teapot', 422: 'Unprocessable', 429: 'Too Many Requests' },
  'The kitchen got it wrong': { 500: 'Internal Server Error', 502: 'Bad Gateway', 503: 'Service Unavailable', 504: 'Gateway Timeout' },
}

const ICON: Record<string, IconName> = { 'It worked': 'tick', 'It moved': 'signpost', 'You got it wrong': 'status', 'The kitchen got it wrong': 'chaos' }

export function StatusTool() {
  const waiter = useWaiter()
  const [code, setCode] = useState(418)
  const path = `/status/${code}`

  async function place() {
    captureAnalyticsEvent('status_test_started', { code })
    const reply = await waiter.serve((signal) => send(path, { signal }))
    if (reply) captureAnalyticsEvent(reply.status === 0 ? 'status_test_failed' : 'status_test_completed', { code, status: reply.status })
  }

  return (
    <Table
      waiter={waiter}
      onSubmit={place}
      intro={<ToolIntro title="Any status you like">Pick a status code and get exactly that back. Good for checking how your client treats each one.</ToolIntro>}
      order={
        <>
          {Object.entries(CODES).map(([legend, codes]) => (
            <Row key={legend} legend={legend} icon={ICON[legend]}>
              {Object.entries(codes).map(([number, name]) => (
                <label key={number} className={word}>
                  <input type="radio" name="code" className="sr-only" checked={code === Number(number)} onChange={() => setCode(Number(number))} />
                  <span className="font-mono font-medium">{number}</span> {name}
                  {code === Number(number) && <PenRing />}
                </label>
              ))}
            </Row>
          ))}
          <Row legend="Something else" icon="pencil">
            <NumberInput label="Status code" value={code} min={200} max={599} onChange={setCode} />
          </Row>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
            <button type="submit" className="btn text-lg"><Icon name="bell" className="h-6 w-6" />Get a {code}</button>
            <p className="font-mono text-sm">GET https://api.lemock.dev{path}</p>
          </div>
        </>
      }
    />
  )
}
