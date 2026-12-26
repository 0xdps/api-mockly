'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { listPublicTemplates } from '@/lib/lemock-api'
import type { MenuItem } from '@/lib/menu'
import type { LeMockTemplate } from '@/types/lemock'
import { groupIcon } from '@/lib/icons'
import { PenInput } from './fields'
import { Icon } from './Icon'
import { PenRing } from './ui'

const PAGE = 24

export function Menu({ groups }: { groups: [string, MenuItem[]][] }) {
  const [search, setSearch] = useState('')
  const [group, setGroup] = useState('')
  const words = search.toLowerCase().trim()
  const matches = (...text: string[]) => text.some((part) => part.toLowerCase().includes(words))
  const total = groups.reduce((sum, [, items]) => sum + items.length, 0)

  const shown = groups
    .filter(([name]) => !group || name === group)
    .map(([name, items]) => [name, items.filter((item) => matches(item.name, item.path, item.description, name))] as const)
    .filter(([, items]) => items.length > 0)
  const count = shown.reduce((sum, [, items]) => sum + items.length, 0)

  return (
    <>
      <section className="gingham border-b-[3px] border-ink">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
          <div className="border-[3px] border-ink bg-panel p-6 sm:p-10">
            <h1 className="text-6xl sm:text-8xl">The menu</h1>
            <label className="mt-8 block max-w-2xl">
              <span className="flex items-center gap-2 text-lg font-bold"><Icon name="search" />What do you need?</span>
              <PenInput type="search" className="mt-1 w-full py-2 text-2xl" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="orders, weather, reviews" />
            </label>
            {search && <button type="button" className="link mt-3 flex items-center gap-1.5" onClick={() => setSearch('')}><Icon name="cross" className="h-4 w-4" />Clear the search</button>}
            <div role="group" aria-label="Category" className="mt-7 flex flex-wrap gap-x-7 gap-y-3 text-lg">
              {['', ...groups.map(([name]) => name)].map((name) => (
                <button key={name} type="button" aria-pressed={name === group} onClick={() => setGroup(name)} className="word relative flex items-center gap-2 capitalize">
                  <Icon name={name ? groupIcon(name) : 'menu'} />
                  {name || 'everything'}
                  {name === group && <PenRing />}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-14">
        <p role="status" className="text-lg">
          {count === total ? `${total} resources, all free, no account needed.` : count === 0 ? `Nothing on the menu matches “${search}”.` : `${count} of ${total} resources`}
        </p>
        {count === 0 && (
          <p className="mt-3 text-lg">
            Try a shorter word, or <Link href="/dashboard/templates/new" className="link">cook your own from a schema</Link>.
          </p>
        )}
        {shown.map(([name, items]) => (
          <section key={name} className="mt-14">
            <h2 className="flex items-center gap-4 border-b-[3px] border-ink pb-3 text-4xl capitalize sm:text-5xl"><Icon name={groupIcon(name)} className="h-10 w-10 sm:h-12 sm:w-12" />{name}</h2>
            <ul className="grid gap-x-12 md:grid-cols-2">
              {items.map((item) => (
                <li key={item.name} className="border-b-2 border-ink/20">
                  <Link href={`/resources/${item.name}`} className="group block py-5">
                    <span className="text-2xl font-extrabold tracking-tight decoration-mock decoration-[3px] underline-offset-4 group-hover:underline"><Marked text={item.path} words={words} /></span>
                    <span className="mt-1 line-clamp-2 leading-snug text-soft"><Marked text={item.description} words={words} /></span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <Shared matches={matches} builtIn={total} />
    </>
  )
}

/** Runs a marker over the part that matches the search. */
function Marked({ text, words }: { text: string; words: string }) {
  const at = words ? text.toLowerCase().indexOf(words) : -1
  if (at < 0) return text
  return <>{text.slice(0, at)}<mark className="bg-ticket text-inherit">{text.slice(at, at + words.length)}</mark>{text.slice(at + words.length)}</>
}

/** Templates other people have made public. The API lists them after the built-in ones. */
function Shared({ matches, builtIn }: { matches: (...text: string[]) => boolean; builtIn: number }) {
  const [templates, setTemplates] = useState<LeMockTemplate[]>([])
  const [more, setMore] = useState(false)
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')

  async function load(offset: number) {
    setState('loading')
    try {
      const page = await listPublicTemplates(PAGE, builtIn + offset)
      setTemplates((before) => (offset === 0 ? page.templates : [...before, ...page.templates]))
      setMore(builtIn + offset + page.templates.length < page.total)
      setState('ready')
    } catch {
      setState('failed')
    }
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(0) }, [])

  const shown = templates.filter((template) => matches(template.name, template.slug, template.description ?? ''))
  return (
    <section className="border-t-[3px] border-ink bg-mock">
      <div className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="flex items-center gap-4 text-5xl sm:text-6xl"><Icon name="kitchen" className="h-12 w-12 sm:h-14 sm:w-14" />Guest chefs</h2>
        <p className="mt-4 max-w-xl text-xl">Templates other developers have shared. You need a free API key to order these.</p>
        <ul className="mt-8 grid gap-x-12 md:grid-cols-2">
          {shown.map((template) => (
            <li key={template.id} className="border-b-2 border-ink/30">
              <Link href={`/templates/${template.id}`} className="group block py-5">
                <span className="text-2xl font-extrabold tracking-tight underline-offset-4 group-hover:underline">{template.name}</span>
                {template.description && <span className="mt-1 line-clamp-2 leading-snug">{template.description}</span>}
              </Link>
            </li>
          ))}
        </ul>
        <div role="status" className="mt-6 text-lg">
          {state === 'loading' && 'Fetching shared templates'}
          {state === 'failed' && <>Shared templates didn’t load. <button type="button" className="font-bold underline underline-offset-4" onClick={() => load(templates.length)}>Try again</button></>}
          {state === 'ready' && shown.length === 0 && (templates.length === 0 ? 'Nobody has shared one yet. Yours could be the first.' : 'None of the shared templates match.')}
        </div>
        <div className="mt-6 flex flex-wrap gap-4">
          {more && state === 'ready' && <button type="button" className="btn bg-panel" onClick={() => load(templates.length)}>Show more</button>}
          <Link href="/dashboard/templates/new" className="btn bg-panel"><Icon name="plus" />Share your own</Link>
        </div>
      </div>
    </section>
  )
}
