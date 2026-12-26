import { ICONS, type IconName } from '@/lib/icons'

/** Decorative: whatever it sits beside must already say what it means. */
export function Icon({ name, className = 'h-5 w-5' }: { name: IconName; className?: string }) {
  const { red, ink, solid } = ICONS[name]
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`shrink-0 overflow-visible ${className}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {red && <path d={red} fill="var(--color-mock)" />}
      {ink && <path d={ink} />}
      {solid && <path d={solid} fill="currentColor" stroke="none" />}
    </svg>
  )
}
