'use client'

import type { ReactNode, Ref } from 'react'
import { dishFor } from '@/lib/order'
import type { WaiterState } from './useWaiter'
import { CopyButton } from './ui'
import { Waiter } from './Waiter'

const STATUS = { taking: 'Taking your order', kitchen: 'In the kitchen', returning: 'On its way' }

/** The waiter standing on an order ticket: the form on the left, the kitchen's reply on the right. */
export function Table({ waiter, intro, order, reply, summary, onSubmit, stage, big = false }: {
  waiter: WaiterState
  intro: ReactNode
  order: ReactNode
  reply?: ReactNode // replaces the usual JSON reply
  summary?: ReactNode // replaces the status code and time
  onSubmit: () => void
  stage?: Ref<HTMLElement>
  big?: boolean
}) {
  const { walker, phase, reply: answer, busy } = waiter
  const bird = big ? 'h-[20rem] w-[20rem] sm:h-[26rem] sm:w-[26rem] xl:h-[30rem] xl:w-[30rem]' : 'h-[17rem] w-[17rem] sm:h-[20rem] sm:w-[20rem]'
  const room = big ? 'h-80 sm:h-[26.5rem] lg:h-auto lg:min-h-[27rem] xl:min-h-[30.5rem]' : 'h-72 sm:h-[20.5rem] lg:h-auto lg:min-h-[21rem]'

  return (
    <section ref={stage} className="relative scroll-mt-14 overflow-x-clip">
      <div aria-hidden="true" className="gingham absolute inset-x-0 bottom-0 h-64 border-t-[3px] border-ink" />
      <div className="relative mx-auto max-w-6xl px-4 pb-14">
        <div className="grid lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div className={big ? 'pb-6 pt-10 lg:pb-16 lg:pt-16' : 'pb-4 pt-10 lg:pb-12 lg:pt-14'}>{intro}</div>
          <div className={`relative ${room}`}>
            <div ref={walker} className={`absolute bottom-0 left-1/2 -translate-x-1/2 ${bird}`}>
              <div className={phase === 'kitchen' ? '-scale-x-100' : ''}>
                <Waiter dish={answer ? dishFor(answer) : 'plain'} covered={phase !== 'served'} walking={busy} />
              </div>
            </div>
          </div>
        </div>

        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            onSubmit()
          }}
          className="relative"
        >
          <div aria-hidden="true" className="absolute inset-0 translate-y-1.5 rotate-[0.7deg] rounded-md border-[3px] border-ink bg-ticket" />
          <div aria-hidden="true" className="absolute inset-0 translate-y-1 -rotate-[0.5deg] rounded-md border-[3px] border-ink bg-ticket" />
          <div className="relative grid rounded-md border-[3px] border-ink bg-ticket lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <div className="min-w-0 p-5 sm:p-7">{order}</div>
            <div className="flex min-w-0 flex-col border-t-[3px] border-dashed border-ink p-5 sm:p-7 lg:border-l-[3px] lg:border-t-0">
              <p role="status" className="flex flex-wrap items-baseline justify-between gap-x-4 text-lg font-bold">
                {phase !== 'served' ? STATUS[phase] : summary ?? (answer && (
                  <>
                    <span className={answer.status >= 200 && answer.status < 400 ? 'text-ok' : 'text-fail'}>
                      {answer.status === 0 ? 'No answer' : answer.status === 200 ? '200 OK' : answer.status}
                    </span>
                    <span className="font-mono text-sm font-normal">{answer.ms} ms</span>
                  </>
                ))}
              </p>
              {reply ?? (
                <>
                  <div className="relative mt-3 h-64 lg:h-auto lg:min-h-44 lg:flex-1">
                    {phase === 'taking' && <p className="text-lg">The real reply lands here.</p>}
                    {phase === 'served' && answer && (
                      <pre tabIndex={0} aria-label="Response" className="arrive absolute inset-0 overflow-auto whitespace-pre-wrap break-words text-[0.8125rem] leading-5">{answer.body}</pre>
                    )}
                  </div>
                  {phase === 'served' && answer && (
                    <p className="mt-3 flex justify-between gap-4 text-sm">
                      <CopyButton text={answer.body} label="Copy reply" />
                      {answer.cache && <span className="font-mono">X-Cache: {answer.cache}</span>}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        </form>
      </div>
    </section>
  )
}
