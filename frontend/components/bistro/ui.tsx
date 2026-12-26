'use client'

import { useEffect, useState, type ReactNode } from 'react'
import type { IconName } from '@/lib/icons'
import { Icon } from './Icon'

/** A ring drawn in pen around whatever is chosen. Its parent must be `relative`. */
export function PenRing() {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 40" preserveAspectRatio="none" className="pointer-events-none absolute -left-3.5 -top-1.5 h-[calc(100%+0.75rem)] w-[calc(100%+1.75rem)] overflow-visible">
      <path pathLength="1" className="pen" d="M60 3 C30 0 4 6 3 20 C2 36 40 39 62 37 C88 35 99 28 97 17 C95 4 60 1 34 6" />
    </svg>
  )
}

function PenStrike() {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 20" preserveAspectRatio="none" className="pointer-events-none absolute -left-1 top-1/2 h-3 w-[calc(100%+0.5rem)] -translate-y-1/2 overflow-visible">
      <path pathLength="1" className="pen" d="M1 13 C24 5 60 15 99 6" />
    </svg>
  )
}

export const word = 'word relative has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-8 has-[:focus-visible]:outline-ink'

export function Row({ legend, icon, children }: { legend: string; icon?: IconName; children: ReactNode }) {
  return (
    <fieldset className="border-b-2 border-ink/25 pb-4 pt-4 first:pt-0">
      <legend className="float-left mb-2 flex w-full items-center gap-2 text-lg font-bold">{icon && <Icon name={icon} />}{legend}</legend>
      <div className="clear-both flex flex-wrap items-end gap-x-7 gap-y-3">{children}</div>
    </fieldset>
  )
}

/** Radio buttons that look like words on an order pad, with the chosen one circled. */
export function Choice<T extends string>({ legend, icon, icons, name, options, value, onChange }: { legend: string; icon?: IconName; icons?: Partial<Record<T, IconName>>; name: string; options: readonly T[]; value: T; onChange: (value: T) => void }) {
  return (
    <Row legend={legend} icon={icon}>
      {options.map((option) => (
        <label key={option} className={`${word} flex items-center gap-2 text-xl`}>
          <input type="radio" name={name} value={option} checked={option === value} onChange={() => onChange(option)} className="sr-only" />
          {icons?.[option] && <Icon name={icons[option]} />}
          {option}
          {option === value && <PenRing />}
        </label>
      ))}
    </Row>
  )
}

/** Cross out what you don't want. */
export function Hold({ legend, icon, options, held, onChange }: { legend: string; icon?: IconName; options: string[]; held: string[]; onChange: (held: string[]) => void }) {
  return (
    <Row legend={legend} icon={icon}>
      {options.map((option) => {
        const out = held.includes(option)
        return (
          <label key={option} className={`${word} font-mono text-sm ${out ? 'text-soft' : ''}`}>
            <input type="checkbox" checked={out} aria-label={`Leave out ${option}`} onChange={() => onChange(out ? held.filter((name) => name !== option) : [...held, option])} className="sr-only" />
            {option}
            {out && <PenStrike />}
          </label>
        )
      })}
    </Row>
  )
}

export function Field({ label, className = '', children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <label className={`block ${className}`}>
      <span className="block text-sm font-bold">{label}</span>
      {children}
    </label>
  )
}

export function CopyButton({ text, label = 'Copy', onCopy }: { text: string; label?: string; onCopy?: () => void }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')

  useEffect(() => {
    if (state === 'idle') return
    const timer = setTimeout(() => setState('idle'), 2000)
    return () => clearTimeout(timer)
  }, [state])

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setState('copied')
      onCopy?.()
    } catch {
      setState('failed')
    }
  }

  return (
    <button type="button" onClick={copy} className="link flex shrink-0 items-center gap-1.5">
      <Icon name={state === 'copied' ? 'tick' : 'copy'} className="h-[1.1em] w-[1.1em]" />
      <span aria-live="polite">{state === 'copied' ? 'Copied' : state === 'failed' ? 'Couldn’t copy' : label}</span>
    </button>
  )
}

export function Code({ code, label }: { code: string; label?: string }) {
  return (
    <figure className="border-[3px] border-ink bg-panel">
      <figcaption className="flex items-center justify-between gap-4 border-b-[3px] border-ink px-4 py-2">
        <span className="font-bold">{label}</span>
        <CopyButton text={code} />
      </figcaption>
      <pre tabIndex={0} className="overflow-x-auto p-4 text-sm leading-6">{code}</pre>
    </figure>
  )
}

export function Problem({ children }: { children: ReactNode }) {
  return <p role="alert" className="border-[3px] border-fail bg-panel px-4 py-3 font-bold text-fail">{children}</p>
}
