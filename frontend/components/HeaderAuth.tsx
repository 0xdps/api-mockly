'use client'

import Link from 'next/link'
import { useAuthContext } from './AuthProvider'
import { Icon } from './bistro/Icon'

export function HeaderAuth() {
  const { user, isLoading } = useAuthContext()
  if (isLoading) return <span className="h-9 w-24" />

  return (
    <Link href={user ? '/dashboard' : '/login'} className="flex items-center gap-2 rounded-full bg-ink px-4 py-1.5 text-base font-bold text-white hover:bg-soft">
      <Icon name={user ? 'kitchen' : 'signIn'} />
      {user ? 'Your kitchen' : 'Sign in'}
    </Link>
  )
}
