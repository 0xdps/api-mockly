import type { Metadata } from 'next'
import Link from 'next/link'
import { Icon } from '@/components/bistro/Icon'
import { Page } from '@/components/Page'
import { groupIcon, type IconName } from '@/lib/icons'
import { groups } from '@/lib/menu'

export const metadata: Metadata = {
  title: 'Sitemap | LeMock',
  description: 'Every page on LeMock.',
}

const PAGES: [string, string, IconName][] = [
  ['/', 'Home', 'house'], ['/templates', 'The menu', 'menu'], ['/docs', 'Docs', 'docs'], ['/playground/echo', 'Echo', 'echo'], ['/playground/status', 'Status codes', 'status'],
  ['/playground/delay', 'Delays', 'delay'], ['/playground/middleware', 'Parameters and headers', 'middleware'], ['/playground/chaos', 'Random failures', 'chaos'], ['/login', 'Sign in', 'signIn'],
]

export default function SitemapPage() {
  return (
    <Page>
      <div className="mx-auto max-w-6xl px-4 py-14">
        <h1 className="text-6xl sm:text-7xl">Every page</h1>
        <ul className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-lg">
          {PAGES.map(([href, label, icon]) => <li key={href}><Link href={href} className="link flex items-center gap-2"><Icon name={icon} />{label}</Link></li>)}
        </ul>
        <div className="mt-12 gap-x-10 border-t-[3px] border-ink pt-10 sm:columns-2 lg:columns-4">
          {groups.map(([group, items]) => (
            <section key={group} className="mb-8 break-inside-avoid">
              <h2 className="flex items-center gap-2.5 text-2xl capitalize"><Icon name={groupIcon(group)} className="h-6 w-6" />{group}</h2>
              <ul className="mt-2">{items.map(({ name, path }) => <li key={name}><Link href={`/resources/${name}`} className="block py-0.5 underline-offset-4 hover:underline">{path}</Link></li>)}</ul>
            </section>
          ))}
        </div>
      </div>
    </Page>
  )
}
