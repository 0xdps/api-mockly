'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { useAuthContext } from '@/components/AuthProvider'
import { Icon } from '@/components/bistro/Icon'
import { PenRing } from '@/components/bistro/ui'
import { Page } from '@/components/Page'

const TABS = [['/dashboard', 'Overview', 'house'], ['/dashboard/templates', 'Templates', 'card'], ['/dashboard/api-keys', 'API keys', 'key']] as const

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading, logout } = useAuthContext()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (!isLoading && !user) router.replace('/login')
  }, [isLoading, user, router])

  return (
    <Page>
      {!user ? (
        <p role="status" className="mx-auto max-w-6xl px-4 py-16 text-xl">Opening your kitchen</p>
      ) : (
        <>
          <div className="border-b-[3px] border-ink bg-ticket">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 py-4">
              <nav aria-label="Your kitchen" className="flex flex-wrap gap-x-8 gap-y-3 text-lg">
                {TABS.map(([href, label, icon]) => {
                  const active = href === '/dashboard' ? pathname === href : pathname.startsWith(href)
                  return <Link key={href} href={href} aria-current={active ? 'page' : undefined} className="word relative flex items-center gap-2"><Icon name={icon} />{label}{active && <PenRing />}</Link>
                })}
              </nav>
              <p className="flex min-w-0 items-center gap-5"><span className="truncate">{user.email}</span><button type="button" onClick={logout} className="link flex shrink-0 items-center gap-1.5"><Icon name="signOut" />Sign out</button></p>
            </div>
          </div>
          <div className="mx-auto max-w-6xl px-4 py-12 lg:py-16">{children}</div>
        </>
      )}
    </Page>
  )
}
