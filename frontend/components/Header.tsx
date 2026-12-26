'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { Icon } from './bistro/Icon'
import { HeaderAuth } from './HeaderAuth'

const LINKS = [
  { href: '/templates', label: 'The menu', event: 'catalog_opened', icon: 'menu' },
  { href: '/playground', label: 'Playground', event: 'playground_opened', icon: 'cloche' },
  { href: '/docs', label: 'Docs', event: 'docs_opened', icon: 'docs' },
] as const
const GITHUB = 'https://github.com/0xdps/api-mockly'

export function Header() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  useEffect(() => setOpen(false), [pathname])

  const links = LINKS.map((link) => {
    const active = pathname === link.href || pathname.startsWith(`${link.href}/`)
    return (
      <Link
        key={link.href}
        href={link.href}
        data-anately-event={link.event}
        aria-current={active ? 'page' : undefined}
        className={`flex items-center gap-2 font-medium underline-offset-4 hover:underline ${active ? 'underline decoration-mock decoration-[3px]' : ''}`}
      >
        <Icon name={link.icon} />
        {link.label}
      </Link>
    )
  })

  return (
    <header className="sticky top-0 z-50 border-b-[3px] border-ink bg-paper">
      <a href="#content" className="skip-link">Skip to content</a>
      <nav aria-label="Primary" className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2.5">
        <Link href="/" data-anately-event="home_opened" data-anately-prop-label="Header Home" className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight">
          <Image src="/logo.png" alt="" width={28} height={28} className="h-7 w-7" />
          LeMock
        </Link>
        <div className="hidden items-center gap-7 md:flex">
          {links}
          <a href={GITHUB} target="_blank" rel="noopener noreferrer" data-anately-event="github_opened" className="flex items-center gap-2 font-medium underline-offset-4 hover:underline"><Icon name="github" />GitHub</a>
          <HeaderAuth />
        </div>
        <button type="button" className="flex items-center gap-2 font-bold md:hidden" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(!open)}>
          <Icon name={open ? 'cross' : 'more'} />
          {open ? 'Close' : 'More'}
        </button>
      </nav>
      {open && (
        <div id="mobile-nav" className="flex flex-col items-start gap-4 border-t-[3px] border-ink px-4 py-5 text-xl md:hidden">
          {links}
          <a href={GITHUB} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 font-medium"><Icon name="github" />GitHub</a>
          <HeaderAuth />
        </div>
      )}
    </header>
  )
}
