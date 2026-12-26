import Link from 'next/link'
import { Icon } from './bistro/Icon'
import type { IconName } from '@/lib/icons'

const COLUMNS: { title: string; links: [string, string, IconName][] }[] = [
  {
    title: 'Use LeMock',
    links: [['The menu', '/templates', 'menu'], ['Playground', '/playground', 'cloche'], ['Docs', '/docs', 'docs'], ['Sitemap', '/sitemap.html', 'map'], ['GitHub', 'https://github.com/0xdps/api-mockly', 'github']],
  },
  {
    title: 'Also by 0xdps',
    links: [['Pinboard GPT', 'https://pinboard-gpt.dps.codes/', 'pin'], ['DevUtil', 'https://devutil.dps.codes/', 'spanner'], ['PingPong', 'https://www.pingpong.codes/', 'paddle'], ['Fake Stack', 'https://fake-stack.readthedocs.io/', 'stack']],
  },
]

export function Footer() {
  return (
    <footer className="border-t-[3px] border-ink bg-ink text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-[1.6fr_1fr_1fr]">
        <div>
          <p className="text-3xl font-extrabold tracking-tight">LeMock</p>
          <p className="mt-2 max-w-xs">A free mock API for prototypes, tests and demos.</p>
          <p className="mt-2">
            Built by <a href="https://dps.codes" target="_blank" rel="noopener noreferrer" className="font-bold underline decoration-mock decoration-[3px] underline-offset-4">0xdps</a>
          </p>
        </div>
        {COLUMNS.map(({ title, links }) => (
          <div key={title}>
            <h2 className="text-lg tracking-tight">{title}</h2>
            <ul className="mt-3 space-y-2">
              {links.map(([label, href, icon]) => (
                <li key={href}>
                  {href.startsWith('/')
                    ? <Link href={href} className="flex w-fit items-center gap-2.5 underline-offset-4 hover:underline"><Icon name={icon} />{label}</Link>
                    : <a href={href} className="flex w-fit items-center gap-2.5 underline-offset-4 hover:underline"><Icon name={icon} />{label}</a>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </footer>
  )
}
