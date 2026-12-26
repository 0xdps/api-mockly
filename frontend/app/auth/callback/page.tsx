'use client'

import { useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import { Waiter } from '@/components/bistro/Waiter'
import { syncUser } from '@/lib/lemock-api'
import { exchangeOAuthCode } from '@/lib/nube'

function Message({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <main id="content" className="flex min-h-screen flex-col items-center justify-center px-4 py-12 text-center">
      <div className="w-64"><Waiter dish="empty" covered={!children} walking={!children} /></div>
      <h1 className="mt-8 text-4xl sm:text-5xl" role="status">{title}</h1>
      {children}
    </main>
  )
}

function Callback() {
  const code = useSearchParams().get('code')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!code) {
      setError('Google didn’t send a sign-in code.')
      return
    }
    ;(async () => {
      const result = await exchangeOAuthCode(code)
      if ('error' in result) {
        setError(`The sign-in code wasn’t accepted: ${result.error}`)
        return
      }
      try {
        await syncUser(result.token)
      } catch {
        // Not fatal: the account is created on the next request that syncs.
      }
      // A full page load, so AuthProvider starts again with the new token.
      window.location.replace('/dashboard')
    })()
  }, [code])

  if (!error) return <Message title="Signing you in" />
  return (
    <Message title="Sign-in didn’t work">
      <p className="mt-4 max-w-md text-lg">{error}</p>
      <a href="/login" className="btn mt-7">Try again</a>
    </Message>
  )
}

export default function AuthCallbackPage() {
  return <Suspense fallback={<Message title="Signing you in" />}><Callback /></Suspense>
}
