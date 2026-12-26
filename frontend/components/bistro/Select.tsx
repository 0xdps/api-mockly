'use client'

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'

export interface Option {
  value: string
  label: string
}

const LONG = 12 // lists longer than this get a box to filter them

/** A dropdown that opens like a slip of paper. Works like a native one: arrows, typing, Enter, Escape, Tab. */
export function Select({ label, value, options, onChange, mono = false, className = '' }: {
  label: string
  value: string
  options: Option[]
  onChange: (value: string) => void
  mono?: boolean
  className?: string
}) {
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const typed = useRef({ text: '', at: 0 })
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [filter, setFilter] = useState('')
  const [place, setPlace] = useState({ up: false, right: false })

  const long = options.length > LONG
  const words = filter.trim().toLowerCase()
  // Labels that start with the text come first, so "or" finds /orders before /authors.
  const rank = ({ label }: Option) => label.toLowerCase().replace(/^\W+/, '').indexOf(words.replace(/^\W+/, '')) === 0 ? 0 : 1
  const shown = words ? options.filter(({ label }) => label.toLowerCase().includes(words)).sort((a, b) => rank(a) - rank(b)) : options
  const chosen = options.find((option) => option.value === value) ?? options[0]
  const activeId = open && shown[active] ? `${id}-${active}` : undefined

  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' })
  }, [activeId])

  function show() {
    const box = button.current!.getBoundingClientRect()
    setPlace({ up: window.innerHeight - box.bottom < 340 && box.top > 340, right: box.left > window.innerWidth / 2 })
    setFilter('')
    setActive(Math.max(0, options.findIndex((option) => option.value === value)))
    setOpen(true)
  }

  function close() {
    setOpen(false)
    button.current?.focus()
  }

  function pick(option?: Option) {
    if (option) onChange(option.value)
    close()
  }

  function onKeyDown(event: KeyboardEvent) {
    const { key } = event
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const letter = key.length === 1 && key !== ' '

    if (!open) {
      if (key === 'ArrowDown' || key === 'ArrowUp') {
        event.preventDefault()
        show()
      } else if (letter) {
        event.preventDefault()
        show()
        if (long) setFilter(key)
        jump(key)
      }
      return
    }

    if (key === 'Tab') return pick(shown[active]) // focus goes back to the button, and Tab moves on from there
    if (letter && long) return // goes into the filter box
    if (key === ' ' && long) return
    if ((key === 'Home' || key === 'End') && long) return
    event.preventDefault()
    if (key === 'Escape') close()
    else if (key === 'Enter' || key === ' ') pick(shown[active])
    else if (key === 'ArrowDown') setActive(Math.min(active + 1, shown.length - 1))
    else if (key === 'ArrowUp') setActive(Math.max(active - 1, 0))
    else if (key === 'Home') setActive(0)
    else if (key === 'End') setActive(shown.length - 1)
    else if (letter) jump(key)
  }

  /** Typing a few letters quickly moves to the first option that starts with them. */
  function jump(letter: string) {
    if (long) return setActive(0)
    const now = Date.now()
    typed.current = { text: (now - typed.current.at < 700 ? typed.current.text : '') + letter.toLowerCase(), at: now }
    const found = options.findIndex((option) => option.label.toLowerCase().startsWith(typed.current.text))
    if (found >= 0) setActive(found)
  }

  const combobox = { role: 'combobox', 'aria-expanded': open, 'aria-controls': `${id}-list`, 'aria-activedescendant': activeId } as const
  return (
    <div
      ref={root}
      className={`relative ${className}`}
      onKeyDown={onKeyDown}
      onKeyUp={(event) => {
        if (event.key === ' ' && open && !long) event.preventDefault() // Firefox would click the button
      }}
      onBlur={(event) => {
        if (!root.current?.contains(event.relatedTarget)) setOpen(false)
      }}
    >
      <span id={`${id}-label`} className="block text-sm font-bold" onClick={() => button.current?.focus()}>{label}</span>
      <button
        ref={button}
        type="button"
        {...(long ? { 'aria-haspopup': 'listbox', 'aria-expanded': open } : { ...combobox, 'aria-haspopup': 'listbox' })}
        aria-labelledby={`${id}-label ${id}-value`}
        onClick={() => (open ? close() : show())}
        className="input flex w-full items-center justify-between gap-4 text-left"
      >
        <span id={`${id}-value`} className={`truncate ${mono ? 'font-mono text-base' : ''}`}>{chosen?.label}</span>
        <svg viewBox="0 0 20 12" aria-hidden="true" className={`h-3 w-5 shrink-0 transition-transform duration-200 ${open ? '-scale-y-100' : ''}`} fill="none" stroke="var(--color-mock)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 2.500 C5 5 7.500 7.500 10 10 C12 7 15 4 18 1.500" />
        </svg>
      </button>

      {open && (
        <div className={`slip absolute z-30 w-max min-w-full max-w-[min(24rem,85vw)] border-[3px] border-ink bg-panel ${place.up ? 'slip-up bottom-full mb-2' : 'top-full mt-2'} ${place.right ? 'right-0' : 'left-0'}`}>
          {long && (
            <div className="border-b-[3px] border-ink p-2">
              <input
                {...combobox}
                aria-autocomplete="list"
                aria-label={`Find in ${label}`}
                autoFocus
                className="w-full bg-transparent px-2 py-1 text-lg caret-mock outline-none"
                placeholder="Type to find one"
                value={filter}
                onChange={(event) => {
                  setFilter(event.target.value)
                  setActive(0)
                }}
              />
            </div>
          )}
          <ul id={`${id}-list`} role="listbox" aria-labelledby={`${id}-label`} className="max-h-64 overflow-y-auto overscroll-contain py-1.5">
            {shown.map((option, index) => (
              <li
                key={option.value}
                id={`${id}-${index}`}
                role="option"
                aria-selected={option.value === value}
                onPointerMove={() => setActive(index)}
                onPointerDown={(event) => event.preventDefault()} // keep focus where it is
                onClick={() => pick(option)}
                className={`flex items-center gap-3 px-3 py-1.5 text-lg leading-snug ${mono ? 'font-mono text-base' : ''} ${index === active ? 'bg-ticket' : ''}`}
              >
                <svg viewBox="0 0 20 16" aria-hidden="true" className="h-4 w-5 shrink-0">
                  {option.value === value && <path pathLength="1" className="pen" d="M2 9 C4 11 6 13 7 14.500 C10 9 14 4 18.500 1.500" />}
                </svg>
                {option.label}
              </li>
            ))}
          </ul>
          {shown.length === 0 && <p role="status" className="px-4 pb-3 text-lg">Nothing matches “{filter}”</p>}
        </div>
      )}
    </div>
  )
}
