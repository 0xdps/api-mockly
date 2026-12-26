import { Waiter } from '@/components/bistro/Waiter'

const LINE = { fill: 'none', stroke: 'var(--color-ink)', strokeWidth: 5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

/** Why mock at all, in three panels. The kitchen is the backend. */
export function Comic() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 lg:py-24">
      <h2 className="max-w-4xl text-5xl sm:text-7xl">Why order from a mock?</h2>
      <ol className="mt-12 grid gap-5 lg:grid-cols-[1fr_1.25fr_1fr]">
        <Panel caption="Your screens are designed. The backend isn’t built, so there’s nothing to put in them.">
          {/* A dashed door that isn't there yet, and a set table with nothing on it. */}
          <svg viewBox="0 0 320 272" aria-hidden="true" className="h-full w-full" {...LINE}>
            <path d="M0 268 H320" />
            <path d="M150 268 V22 H296 V268" strokeDasharray="13 11" />
            <circle cx="223" cy="82" r="30" strokeDasharray="13 11" />
            <g transform="rotate(-6 223 168)">
              <path d="M172 146 L223 118 L274 146" strokeWidth="4" />
              <rect x="136" y="146" width="174" height="48" rx="5" fill="var(--color-mock)" />
              <text x="223" y="179" textAnchor="middle" fill="var(--color-ink)" stroke="none" fontSize="26" fontWeight="800" letterSpacing="-0.8">Not built yet</text>
            </g>
            <path d="M62 268 V196 M36 268 H88" />
            <path d="M4 192 H122 L114 214 H12 Z" fill="#fff" />
            <path d="M34 184 C46 190 80 190 92 184" fill="#fff" />
            <path d="M22 186 v-26 M16 160 v10 a6 6 0 0 0 12 0 v-10 M106 186 v-30 q-8 12 0 18" strokeWidth="4" />
            <path d="M46 150 q-8 -10 0 -20 M64 142 q-8 -10 0 -20 M82 150 q-8 -10 0 -20" strokeWidth="4" strokeDasharray="1 9" />
          </svg>
        </Panel>
        <Panel tone="bg-ticket" caption="So you order from LeMock. Same shape, realistic data, and you build the whole app against it.">
          <div className="mx-auto h-full w-[19rem] max-w-full"><Waiter dish="plain" covered={false} walking={false} /></div>
        </Panel>
        <Panel caption="The real kitchen opens. You change one line, and nothing else in the app moves.">
          <svg viewBox="0 0 320 272" aria-hidden="true" className="h-full w-full" {...LINE}>
            <path d="M0 268 H320" />
            <path d="M94 268 V22 H240 V268 Z" fill="var(--color-ink)" />
            <path d="M240 22 L300 44 V272 L240 268 Z" fill="var(--color-mock)" />
            <ellipse cx="271" cy="98" rx="15" ry="26" fill="#fff" />
            <path d="M252 158 v26" />
            <path d="M74 40 l-24 -14 M70 74 h-32 M78 108 l-26 12" />
            {/* chef's hat, waving from inside */}
            <path d="M136 118 C112 114 114 78 142 80 C146 58 186 58 190 80 C218 78 220 114 198 118 V146 H136 Z" fill="#fff" />
            <path d="M136 132 H198" strokeWidth="4" />
            <g transform="rotate(-4 160 208)">
              <rect x="6" y="166" width="270" height="86" rx="5" fill="var(--color-ticket)" />
              <g fill="var(--color-ink)" stroke="none" fontFamily="var(--font-mono)" fontSize="22">
                <text x="24" y="200">api.lemock.dev</text>
                <text x="24" y="236" fontWeight="600">api.yourapp.com</text>
              </g>
              <path d="M18 194 C80 189 140 198 214 191" stroke="var(--color-mock)" strokeWidth="6" />
            </g>
          </svg>
        </Panel>
      </ol>
    </section>
  )
}

function Panel({ caption, tone = 'bg-panel', children }: { caption: string; tone?: string; children: React.ReactNode }) {
  return (
    <li className="flex flex-col border-[3px] border-ink bg-panel">
      <div className={`h-72 overflow-hidden px-4 pt-4 ${tone}`}>{children}</div>
      <p className="flex-1 border-t-[3px] border-ink px-5 py-4 text-lg leading-snug">{caption}</p>
    </li>
  )
}
