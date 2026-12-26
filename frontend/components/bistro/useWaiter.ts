'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { getApiUrl } from '@/lib/api'
import type { Reply } from '@/lib/order'

export type Phase = 'taking' | 'kitchen' | 'returning' | 'served'

/** Sends one real request. A failed one is still a reply, so it never throws. */
export async function send(path: string, init: RequestInit): Promise<Reply> {
  const started = performance.now()
  try {
    const response = await fetch(getApiUrl() + path, init)
    const text = await response.text()
    const ms = Math.round(performance.now() - started)
    const reply = { path, status: response.status, ms, cache: response.headers.get('X-Cache') }
    try {
      const json = JSON.parse(text)
      const list = Array.isArray(json) ? json : json?.data
      return { ...reply, body: JSON.stringify(json, null, 2), records: Array.isArray(list) ? list.length : 1 }
    } catch {
      return { ...reply, body: text || 'This status has no body.', records: text ? 1 : 0 }
    }
  } catch {
    return { path, status: 0, ms: Math.round(performance.now() - started), body: 'The API didn’t answer. Check your connection and order again.', records: 0 }
  }
}

const stillPlease = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** The waiter's routine: off to the kitchen, wait for the real reply, bring it back. */
export function useWaiter() {
  const walker = useRef<HTMLDivElement>(null)
  const running = useRef<AbortController | null>(null)
  const [phase, setPhase] = useState<Phase>('taking')
  const [reply, setReply] = useState<Reply | null>(null)

  const walk = useCallback(async (to: 'kitchen' | 'table') => {
    const bird = walker.current
    if (!bird || stillPlease()) return
    const left = (bird.offsetParent?.getBoundingClientRect().left ?? 0) + bird.offsetLeft
    const away = `translateX(${window.innerWidth - left + 60}px)`
    await bird.animate(
      { transform: to === 'kitchen' ? ['none', away] : [away, 'none'] },
      { duration: 850, easing: to === 'kitchen' ? 'ease-in' : 'ease-out', fill: 'forwards' },
    ).finished
  }, [])

  /** `onFoot` is false for the order that is already waiting when a page opens. */
  const serve = useCallback(async (request: (signal: AbortSignal) => Promise<Reply>, onFoot = true) => {
    running.current?.abort()
    running.current = new AbortController()
    const { signal } = running.current

    setPhase('kitchen')
    const answer = request(signal)
    try {
      if (onFoot) await walk('kitchen')
      const next = await answer
      if (signal.aborted) return null
      setReply(next)
      setPhase('returning')
      if (onFoot) await walk('table')
      if (signal.aborted) return null
      setPhase('served')
      return next
    } catch {
      return null // his walk was cancelled
    }
  }, [walk])

  const cancel = useCallback(() => {
    running.current?.abort()
    walker.current?.getAnimations().forEach((animation) => animation.cancel())
    setReply(null)
    setPhase('taking')
  }, [])

  useEffect(() => () => running.current?.abort(), [])

  return { walker, phase, reply, serve, cancel, busy: phase === 'kitchen' || phase === 'returning' }
}

export type WaiterState = ReturnType<typeof useWaiter>
