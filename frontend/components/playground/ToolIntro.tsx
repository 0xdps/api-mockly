'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Icon } from '@/components/bistro/Icon'
import { PenRing } from '@/components/bistro/ui'

const TOOLS = ['echo', 'status', 'delay', 'middleware', 'chaos'] as const

/** The heading of a playground tool, with links to the others. */
export function ToolIntro({ title, children }: { title: string; children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <>
      <nav aria-label="Tools" className="mb-9 flex flex-wrap gap-x-7 gap-y-3 pl-1 text-lg">
        {TOOLS.map((tool) => {
          const active = pathname === `/playground/${tool}`
          return (
            <Link key={tool} href={`/playground/${tool}`} aria-current={active ? 'page' : undefined} data-anately-event="playground_tab_selected" data-anately-prop-label={`Playground Tab ${tool}`} className="word relative flex items-center gap-2 capitalize">
              <Icon name={tool} />
              {tool}
              {active && <PenRing />}
            </Link>
          )
        })}
      </nav>
      <h1 className="text-5xl sm:text-7xl">{title}</h1>
      <p className="mt-5 max-w-lg text-xl leading-snug">{children}</p>
    </>
  )
}
