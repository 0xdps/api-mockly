'use client'

import { useState } from 'react'
import { Icon } from '@/components/bistro/Icon'
import { Table } from '@/components/bistro/Table'
import { Choice, Field, Row } from '@/components/bistro/ui'
import { send, useWaiter } from '@/components/bistro/useWaiter'
import { captureAnalyticsEvent } from '@/lib/analytics'
import { ToolIntro } from './ToolIntro'

const WAYS = { 'on any endpoint': (ms: number) => `/users?limit=4&delay=${ms}`, 'on its own': (ms: number) => `/delay/${ms}` } as const
type Way = keyof typeof WAYS

export function DelayTool() {
  const waiter = useWaiter()
  const [delay, setDelay] = useState(3000)
  const [way, setWay] = useState<Way>('on any endpoint')
  const path = WAYS[way](delay)
  const { phase, reply } = waiter

  async function place() {
    captureAnalyticsEvent('delay_test_started', { delay, testType: way })
    const reply = await waiter.serve((signal) => send(path, { signal }))
    if (reply) captureAnalyticsEvent(reply.status === 200 ? 'delay_test_completed' : 'delay_test_failed', { delay, actual: reply.ms, testType: way })
  }

  function stop() {
    captureAnalyticsEvent('delay_test_cancelled', { delay, testType: way })
    waiter.cancel()
  }

  return (
    <Table
      waiter={waiter}
      onSubmit={place}
      intro={<ToolIntro title="Take your time">Hold a reply for up to 30 seconds. Use it to see your loading states, and to find out if your timeouts work.</ToolIntro>}
      order={
        <>
          <Row legend="How long should he take?" icon="delay">
            <Field label={`${(delay / 1000).toFixed(1)} seconds`} className="w-full">
              <input type="range" min={0} max={30000} step={500} value={delay} onChange={(e) => setDelay(Number(e.target.value))} className="snail mt-2 w-full" />
            </Field>
          </Row>
          <Choice legend="Where?" icon="signpost" name="way" options={Object.keys(WAYS) as Way[]} value={way} onChange={setWay} />
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
            <button type="submit" className="btn text-lg" disabled={waiter.busy}><Icon name="bell" className="h-6 w-6" />Send him off</button>
            {waiter.busy && <button type="button" className="link flex items-center gap-1.5" onClick={stop}><Icon name="cross" />Call him back</button>}
            <p className="min-w-0 break-all font-mono text-sm">GET https://api.lemock.dev{path}</p>
          </div>
          {phase === 'served' && reply?.status === 200 && (
            <p className="arrive mt-5 text-lg">You asked for {delay} ms and waited {reply.ms} ms. The other {Math.max(0, reply.ms - delay)} ms was the trip itself.</p>
          )}
        </>
      }
    />
  )
}
