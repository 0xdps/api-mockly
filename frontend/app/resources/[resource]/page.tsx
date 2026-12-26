import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Icon } from '@/components/bistro/Icon'
import { OrderTicket } from '@/components/bistro/OrderTicket'
import { Recipe } from '@/components/bistro/Recipe'
import { Page } from '@/components/Page'
import { groupIcon } from '@/lib/icons'
import { findSchema, menu } from '@/lib/menu'

type Props = { params: Promise<{ resource: string }> }

export function generateStaticParams() {
  return menu.map(({ name }) => ({ resource: name }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const entry = findSchema((await params).resource)
  if (!entry) return { title: 'Not on the menu | LeMock' }

  const title = `${entry.schema.title ?? entry.name} mock API | LeMock`
  const description = entry.schema.description ?? `Free mock ${entry.name} data from a URL, for testing and development.`
  return {
    title,
    description,
    alternates: { canonical: `https://www.lemock.dev/resources/${entry.name}` },
    openGraph: { title, description, type: 'website' },
    twitter: { card: 'summary', title, description },
  }
}

export default async function ResourcePage({ params }: Props) {
  const entry = findSchema((await params).resource)
  if (!entry) notFound()

  const item = menu.find(({ name }) => name === entry.name)!
  const others = menu.filter(({ group, name }) => group === item.group && name !== item.name)
  return (
    <Page>
      <OrderTicket
        base={item.path}
        fields={Object.keys(entry.schema.properties ?? {})}
        intro={
          <>
            <h1 className="break-words text-6xl sm:text-7xl">{item.path}</h1>
            <p className="mt-5 max-w-lg text-lg leading-snug sm:text-xl">{item.description}</p>
          </>
        }
      />
      <Recipe schema={entry.schema} />
      <section className="border-t-[3px] border-ink bg-mock">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <h2 className="flex items-center gap-3 text-3xl sm:text-4xl"><Icon name={groupIcon(item.group)} className="h-9 w-9" /><span>{others.length > 0 ? <>Also in <span className="capitalize">{item.group}</span></> : 'More on the menu'}</span></h2>
          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-3 font-mono">
            {others.map(({ name, path }) => <li key={name}><Link href={`/resources/${name}`} className="underline-offset-4 hover:underline">{path}</Link></li>)}
            <li><Link href="/templates" className="flex items-center gap-2 font-sans font-bold underline underline-offset-4"><Icon name="menu" />See the whole menu</Link></li>
          </ul>
        </div>
      </section>
    </Page>
  )
}
