'use client'

import { useEffect, useId, useRef, useState, type ComponentProps } from 'react'

let ruler: CanvasRenderingContext2D | null = null

/** A one-line field with a pencil that writes along with you, then lifts off when you pause. */
export function PenInput({ className = '', onInput, ...props }: ComponentProps<'input'>) {
  const field = useRef<HTMLInputElement>(null)
  const pencil = useRef<HTMLSpanElement>(null)
  const pause = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(pause.current), [])

  function write() {
    const input = field.current
    const pen = pencil.current
    ruler ??= document.createElement('canvas').getContext('2d')
    if (!input || !pen || !ruler) return

    const style = getComputedStyle(input)
    ruler.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
    const text = input.type === 'password' ? '•'.repeat(input.value.length) : input.value
    const written = ruler.measureText(text.slice(0, input.selectionEnd ?? text.length)).width
    const x = Math.min(parseFloat(style.paddingLeft) + written - input.scrollLeft, input.clientWidth)
    pen.style.translate = `${Math.max(0, x)}px 0`
    pen.style.opacity = '1'
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      pen.firstElementChild?.animate({ transform: ['rotate(0)', 'rotate(-10deg) translateY(-2px)', 'rotate(5deg)', 'rotate(0)'] }, 170)
    }
    clearTimeout(pause.current)
    pause.current = setTimeout(() => { pen.style.opacity = '0' }, 900)
  }

  return (
    <span className="relative block overflow-x-clip">
      <input
        ref={field}
        {...props}
        className={`input ${className}`}
        onInput={(event) => {
          onInput?.(event)
          write()
        }}
      />
      <span ref={pencil} aria-hidden="true" className="pointer-events-none absolute bottom-2 left-0 opacity-0 transition-opacity duration-200">
        {/* eslint-disable-next-line @next/next/no-img-element -- the same drawing as the cursor */}
        <img src="/cursors/pencil.svg" alt="" width={26} height={26} className="block origin-bottom-left" />
      </span>
    </span>
  )
}

/** A number with − and + beside it. Keeps what is typed until it is in range, so it can be cleared and retyped. */
export function NumberInput({ label, value, min, max, step = 1, onChange }: { label: string; value: number; min: number; max: number; step?: number; onChange: (value: number) => void }) {
  const id = useId()
  const [text, setText] = useState(String(value))
  useEffect(() => setText(String(value)), [value])

  const bump = (by: number) => {
    // From 1, a step of 10 goes to 10 rather than 11.
    const next = by > 0 ? Math.floor(value / step) * step + step : Math.ceil(value / step) * step - step
    onChange(Math.min(max, Math.max(min, next)))
  }
  const button = 'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-2xl font-bold leading-none hover:bg-mock disabled:opacity-30 disabled:hover:bg-transparent'

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-bold">{label}</label>
      <div className="input flex w-fit items-center gap-1 focus-within:bg-panel">
        <button type="button" tabIndex={-1} aria-label={`${label}: less`} disabled={value <= min} onClick={() => bump(-1)} className={button}>−</button>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          step={step}
          value={text}
          onChange={(event) => {
            setText(event.target.value)
            const next = Number(event.target.value)
            if (event.target.value !== '' && Number.isInteger(next) && next >= min && next <= max) onChange(next)
          }}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
            event.preventDefault()
            bump(event.key === 'ArrowUp' ? 1 : -1)
          }}
          onFocus={(event) => event.target.select()}
          onBlur={() => setText(String(value))}
          className="bare-number bg-transparent text-center caret-mock outline-none"
          style={{ width: `${String(max).length + 1}ch` }}
        />
        <button type="button" tabIndex={-1} aria-label={`${label}: more`} disabled={value >= max} onClick={() => bump(1)} className={button}>+</button>
      </div>
    </div>
  )
}
