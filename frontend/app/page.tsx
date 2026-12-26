import Link from 'next/link'
import { Page } from '@/components/Page'
import { Icon } from '@/components/bistro/Icon'
import { Comic } from '@/components/home/Comic'
import { Service } from '@/components/home/Service'
import { groupIcon } from '@/lib/icons'
import { groups, menu } from '@/lib/menu'

export default function Home() {
  return (
    <Page>
      <Service
        intro={
          <>
            <h1 className="text-[13.2vw] leading-[0.9] sm:text-[6rem] lg:text-[clamp(5rem,7.4vw,6.6rem)]">
              <span className="block whitespace-nowrap">Backend’s late.</span> <span className="block whitespace-nowrap">Lunch isn’t.</span>
            </h1>
            <p className="mt-7 max-w-lg text-xl leading-snug sm:text-2xl">
              LeMock is a free mock API. Order realistic JSON now, and switch to your own backend when it’s ready.
            </p>
          </>
        }
      >
        <Comic />
      </Service>

      <section id="menu" className="mx-auto max-w-6xl px-4 py-16 lg:py-24">
        <div className="border-[3px] border-ink bg-panel p-2">
          <div className="border-2 border-ink px-5 py-10 sm:px-10 sm:py-14">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <h2 className="text-5xl sm:text-7xl">The menu</h2>
              <p className="max-w-xs text-lg leading-snug">
                {menu.length} dishes, all free, no account.{' '}
                <Link href="/templates" data-anately-event="hero_templates_opened" className="link inline-flex items-center gap-1.5"><Icon name="search" />Search the menu</Link>
              </p>
            </div>
            <div className="mt-12 gap-x-10 sm:columns-2 lg:columns-4">
              {groups.map(([group, items]) => (
                <section key={group} className="mb-9 break-inside-avoid">
                  <h3 className="flex items-center gap-2.5 border-b-[3px] border-ink pb-1.5 text-2xl capitalize"><Icon name={groupIcon(group)} className="h-6 w-6" />{group}</h3>
                  <ul className="mt-2">
                    {items.map(({ name, path }) => (
                      <li key={name}><Link href={`/resources/${name}`} className="block py-1 font-mono text-sm hover:bg-ticket">{path}</Link></li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </div>
        </div>
      </section>
    </Page>
  )
}
