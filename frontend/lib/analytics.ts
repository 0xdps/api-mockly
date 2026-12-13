type EventProperties = Record<string, string | number | boolean | null | undefined>

interface AnalyticsEvent {
  event: string
  url?: string | null
  referrer?: string | null
  props?: EventProperties
}

declare global {
  interface Window {
    glass?: {
      init: (options: {
        host: string
        project: string
        persistence: 'cookieless'
        flags: boolean
        autocapture: { errors: boolean }
        beforeSend: (event: AnalyticsEvent) => AnalyticsEvent | null
      }) => void
      capture: (eventName: string, properties?: EventProperties) => void
    }
  }
}

export function captureAnalyticsEvent(eventName: string, properties?: EventProperties) {
  if (typeof window === 'undefined') return

  try {
    window.glass?.capture(eventName, properties)
  } catch {
    // Analytics failures must not block user actions.
  }
}
