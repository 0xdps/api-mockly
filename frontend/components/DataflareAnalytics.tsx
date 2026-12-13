'use client'

import { useEffect } from 'react'
import Script from 'next/script'
import { captureAnalyticsEvent } from '@/lib/analytics'

const host = 'https://analytics.0xlabs.space'

function initializeAnalytics() {
  window.glass?.init({
    host,
    project: 'api-mockly',
    persistence: 'cookieless',
    flags: false,
    autocapture: { errors: false },
    beforeSend(event) {
      const url = new URL(event.url ?? window.location.href)
      if (url.pathname.replace(/\/$/, '') === '/auth/callback') return null

      const path = url.pathname.replace(/^(\/dashboard\/templates\/)(?!new\/?$)[^/]+\/?$/, '$1:id')
      const props = { ...event.props }
      if (event.event === '$click') {
        delete props.text
        delete props.id
        if (typeof props.href === 'string') {
          const destination = new URL(props.href, url)
          props.href = destination.protocol === 'https:' || destination.protocol === 'http:'
            ? destination.origin
            : undefined
        }
      }
      return {
        ...event,
        url: url.origin + path,
        referrer: event.referrer ? new URL(event.referrer).origin : null,
        props,
      }
    },
  })
}

export function DataflareAnalytics() {
  useEffect(() => {
    function handleSubmit() {
      captureAnalyticsEvent('form_submitted')
    }

    document.addEventListener('submit', handleSubmit)
    return () => document.removeEventListener('submit', handleSubmit)
  }, [])

  return <Script src={host + '/s.js'} strategy="afterInteractive" onReady={initializeAnalytics} />
}
