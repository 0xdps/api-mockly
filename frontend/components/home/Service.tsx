'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from '@/components/bistro/Icon'
import { Table } from '@/components/bistro/Table'
import { Choice } from '@/components/bistro/ui'
import { send, useWaiter } from '@/components/bistro/useWaiter'
import { Dish, Plate } from '@/components/bistro/Waiter'
import type { DishName } from '@/lib/order'

const RESOURCES = ['users', 'orders', 'movies', 'flights', 'weather'] as const

const STYLES: { dish: DishName; label: string; query: string; title: string; why: string }[] = [
  { dish: 'plain', label: 'as it comes', query: 'limit=4', title: 'As it comes', why: 'Four records, straight away.' },
  { dish: 'late', label: 'late', query: 'delay=3000', title: 'Served late', why: 'Takes three seconds. Does your page show it’s loading?' },
  { dish: 'burnt', label: 'burnt', query: 'flakyRate=1', title: 'Burnt', why: 'Comes back as a 503. Can people try again?' },
  { dish: 'empty', label: 'empty', query: 'q=nothing-like-this', title: 'Empty plate', why: 'A good reply with nothing in it. What do people see?' },
  { dish: 'french', label: 'in French', query: 'locale=fr-FR', title: 'In French', why: 'Names and cities from another country. Do they still fit?' },
  { dish: 'many', label: 'for 100', query: 'limit=100', title: 'For a hundred', why: 'A hundred records at once. Does the list still scroll?' },
]

export function Service({ intro, children }: { intro: ReactNode; children: ReactNode }) {
  const stage = useRef<HTMLElement>(null)
  const waiter = useWaiter()
  const { serve } = waiter
  const [resource, setResource] = useState<(typeof RESOURCES)[number]>('users')
  const [style, setStyle] = useState(STYLES[0])
  const path = `/${resource}?${style.query}`

  // The first order is already waiting when the page opens.
  useEffect(() => {
    serve((signal) => send(`/users?${STYLES[0].query}`, { signal }), false)
  }, [serve])

  function orderSpecial(special: (typeof STYLES)[number]) {
    setStyle(special)
    stage.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    serve((signal) => send(`/${resource}?${special.query}`, { signal }))
  }

  return (
    <>
      <Table
        big
        stage={stage}
        waiter={waiter}
        intro={intro}
        onSubmit={() => serve((signal) => send(path, { signal }))}
        order={
          <>
            <Choice
              legend="What would you like?"
              icon="cloche"
              icons={{ users: 'people', orders: 'commerce', movies: 'media', flights: 'travel', weather: 'location' }}
              name="resource"
              options={RESOURCES} value={resource} onChange={setResource} />
            <Choice
              legend="How would you like it?"
              icon="middleware"
              name="style"
              options={STYLES.map(({ label }) => label)}
              value={style.label}
              onChange={(label) => setStyle(STYLES.find((style) => style.label === label) ?? STYLES[0])}
            />
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
              <button type="submit" className="btn text-lg"><Icon name="bell" className="h-6 w-6" />Place order</button>
              <p className="min-w-0 break-all font-mono text-sm">GET https://api.lemock.dev{path}</p>
            </div>
          </>
        }
      />

      {children}

      <section className="border-y-[3px] border-ink bg-mock">
        <div className="mx-auto max-w-6xl px-4 py-16 lg:py-24">
          <h2 className="max-w-3xl text-5xl sm:text-7xl">Order it wrong on purpose</h2>
          <p className="mt-5 max-w-xl text-xl">Every special is one parameter on the URL. Serve them to your app and see what it does.</p>
          <ul className="mt-12 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {STYLES.map((special) => (
              <li key={special.dish}>
                <button type="button" onClick={() => orderSpecial(special)} className="group block w-full text-left">
                  <svg viewBox="-6 176 218 184" aria-hidden="true" className="h-44 origin-bottom-left transition-transform duration-200 group-hover:-rotate-3" fill="none" stroke="var(--color-ink)" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
                    <Plate />
                    <Dish name={special.dish} />
                  </svg>
                  <span className="mt-4 block text-2xl font-extrabold tracking-tight underline-offset-4 group-hover:underline">{special.title}</span>
                  <span className="mt-1 block text-lg leading-snug">{special.why}</span>
                  <span className="mt-2 block font-mono text-sm font-medium">?{special.query}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  )
}
