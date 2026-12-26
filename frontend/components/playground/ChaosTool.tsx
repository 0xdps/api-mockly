'use client'

import { useState } from 'react'
import { NumberInput } from '@/components/bistro/fields'
import { Icon } from '@/components/bistro/Icon'
import { Table } from '@/components/bistro/Table'
import { Row } from '@/components/bistro/ui'
import { send, useWaiter } from '@/components/bistro/useWaiter'
import { captureAnalyticsEvent } from '@/lib/analytics'
import type { Reply } from '@/lib/order'
import { ToolIntro } from './ToolIntro'

export function ChaosTool() {
  const waiter = useWaiter()
  const [total, setTotal] = useState(50)
  const [together, setTogether] = useState(5)
  const [failures, setFailures] = useState(30)
  const [slowest, setSlowest] = useState(1000)
  const [replies, setReplies] = useState<Reply[]>([])
  const [ordered, setOrdered] = useState(0)

  const good = replies.filter(({ status }) => status === 200).length
  const average = replies.length ? Math.round(replies.reduce((sum, { ms }) => sum + ms, 0) / replies.length) : 0

  /** Keeps `together` requests in the air until all are back, or until stopped. */
  async function rush(signal: AbortSignal): Promise<Reply> {
    const started = performance.now()
    const done: Reply[] = []
    let next = 0
    async function runner() {
      while (next++ < total && !signal.aborted) {
        const delay = Math.floor(Math.random() * slowest)
        const reply = await send(`/users?limit=5&delay=${delay}&flakyRate=${failures / 100}`, { signal })
        if (signal.aborted) return
        done.push(reply)
        setReplies([...done])
      }
    }
    await Promise.all(Array.from({ length: Math.min(together, total) }, runner))
    const ok = done.filter(({ status }) => status === 200).length
    return { path: '', status: ok === done.length ? 200 : 503, ms: Math.round(performance.now() - started), body: '', records: done.length }
  }

  async function place() {
    setReplies([])
    setOrdered(total)
    captureAnalyticsEvent('chaos_test_started', { totalRequests: total, concurrentRequests: together, flakyRate: failures, maxDelay: slowest })
    const result = await waiter.serve(rush)
    if (result) captureAnalyticsEvent('chaos_test_completed', { totalRequests: total, completed: result.records })
  }

  function stop() {
    captureAnalyticsEvent('chaos_test_cancelled', { completed: replies.length, totalRequests: ordered })
    waiter.cancel()
  }

  return (
    <Table
      waiter={waiter}
      onSubmit={place}
      summary={`All ${replies.length} orders are back`}
      intro={<ToolIntro title="The lunch rush">A lot of orders at once, some slow and some burnt. See how many come back, and whether your numbers match the failure rate.</ToolIntro>}
      order={
        <>
          <Row legend="How busy is it?" icon="people">
            <NumberInput label="Orders" value={total} min={1} max={200} step={10} onChange={setTotal} />
            <NumberInput label="At the same time" value={together} min={1} max={20} onChange={setTogether} />
          </Row>
          <Row legend="How bad is it?" icon="chaos">
            <NumberInput label="Burnt (% of the time)" value={failures} min={0} max={100} step={10} onChange={setFailures} />
            <NumberInput label="Late by up to (ms)" value={slowest} min={0} max={10000} step={500} onChange={setSlowest} />
          </Row>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
            <button type="submit" className="btn text-lg" disabled={waiter.busy}><Icon name="bell" className="h-6 w-6" />Start the rush</button>
            {waiter.busy && <button type="button" className="link flex items-center gap-1.5" onClick={stop}><Icon name="cross" />Stop</button>}
          </div>
        </>
      }
      reply={
        ordered === 0 ? (
          <p className="mt-3 text-lg">Every plate is one real request. White came back fine, dark came back burnt.</p>
        ) : (
          <div className="mt-3 flex flex-1 flex-col justify-between gap-6">
            <div className="flex flex-wrap content-start gap-1.5" aria-hidden="true">
              {Array.from({ length: ordered }, (_, index) => {
                const reply = replies[index]
                return <span key={index} title={reply && `${reply.status}, ${reply.ms} ms`} className={`h-6 w-6 rounded-full border-[3px] border-ink ${!reply ? 'border-dashed opacity-40' : reply.status === 200 ? 'arrive bg-panel' : 'arrive bg-ink'}`} />
              })}
            </div>
            <dl className="grid grid-cols-3 gap-4">
              {[['Fine', good], ['Burnt', replies.length - good], ['Average', `${average} ms`]].map(([label, value]) => (
                <div key={label}><dt className="font-bold">{label}</dt><dd className="text-3xl font-extrabold tracking-tight">{value}</dd></div>
              ))}
            </dl>
          </div>
        )
      }
    />
  )
}
