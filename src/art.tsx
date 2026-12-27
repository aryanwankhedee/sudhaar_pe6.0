import { useId, useState, type CSSProperties } from 'react'
import { useT } from './store'

/** A drawn page. It stands for a kind of problem, never for a real or inspected file. */

export type PageKind = 'cut' | 'blurred' | 'dark' | 'unsigned' | 'plain' | 'full' | 'other'
export function PagePicture({ kind, label, small }: { kind: PageKind; label: string; small?: boolean }) {
  const id = useId(), t = useT()
  const rows = kind === 'other' ? [52, 66, 80, 94] : [52, 64, 76, 88, 100, 112, 124, 136]
  return (
    <figure className={`page ${small ? 'small' : ''}`}>
      <svg viewBox="0 0 150 200" role="img" aria-label={label}>
        <defs>
          <clipPath id={id}><path d={kind === 'cut' ? 'M8 6h134v134l-22 5-24-6-26 7-24-6-22 5-16-4z' : 'M8 6h134v188H8z'} /></clipPath>
          <filter id={`${id}b`}><feGaussianBlur stdDeviation="2.6" /></filter>
        </defs>
        {kind === 'cut' && <path d="M8 142v52h134v-52" className="gone" />}
        <g clipPath={`url(#${id})`}>
          <rect x="8" y="6" width="134" height="188" className="sheet" />
          <g filter={kind === 'blurred' ? `url(#${id}b)` : undefined}>
            <rect x="8" y="6" width="134" height="22" className="head" />
            <rect x="20" y="36" width={kind === 'other' ? 40 : 66} height="6" className="strong" />
            {rows.map((y, i) => <rect key={y} x="20" y={y} width={[108, 96, 104, 84][i % 4]} height="4" className="line" />)}
            {kind === 'other' ? <circle cx="75" cy="146" r="24" className="seal" /> : <><rect x="20" y="152" width="48" height="4" className="line" /><circle cx="116" cy="164" r="13" className="seal" />{kind === 'unsigned' ? <rect x="16" y="164" width="62" height="20" className="gone" /> : <path d="M20 176c8-13 13-9 10 0s9 1 13-4 6 6 14 0" className="sign" />}</>}
          </g>
          {kind === 'dark' && <path d="M8 6h134v70L70 194H8z" className="shadow" />}
        </g>
        {kind === 'cut' && <text x="75" y="174" textAnchor="middle" className="gone-text">{t('missing', 'दिसत नाही')}</text>}
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  )
}

const PLANE = 'M-15-9 17 0-15 9-9 1.4 5 0-9-1.4z'
const LOOP = 'M4 134C96 140 176 122 206 78 224 48 190 22 170 46 148 78 232 116 372 30'
const LATE = (h: number) => h < 6 || h >= 19

/** The top of the first page: the Sahyadri hills, the sun or the moon by the clock, and a paper plane that comes back round. No words. */
export function Sky() {
  const id = useId(), [flight, setFlight] = useState(0), night = LATE(new Date().getHours())
  return (
    <div className="sky" aria-hidden="true">
      <svg className="orb" viewBox="0 0 60 60">{night
        ? <><path d="M38 12a19 19 0 1 0 12 28A21 21 0 0 1 38 12z" />{[[8, 8, 1.4], [52, 14, 1.6], [3, 40, 1.1], [57, 52, 1.2]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} className="star" style={{ animationDelay: `${0.5 + i * 0.35}s` }} />)}</>
        : <circle cx="30" cy="30" r="17" />}</svg>
      <svg className="hills" viewBox="0 0 1440 190" preserveAspectRatio="xMidYMax slice">
        <path d="M0 190V104L58 70l34 8 60-40h78l28 36 86 24 74-38 60 16 56-32h88l28 30 98 32 88-46 66 20 60-50h84l32 42 74 18 70-34 68 26 62 14 56-8L1440 96V190z" />
        <path d="M0 190V146l110-30 90 22 116-42h62l46 34 146 24 128-44 108 28 96-20h72l60 32 134 14 116-42 66 8 92 18V190z" />
      </svg>
      <svg className="flight" key={flight} viewBox="0 0 390 150" onPointerEnter={() => setFlight(n => n + 1)}>
        <rect width="390" height="150" fill="none" pointerEvents="all" />
        <mask id={id}><path d={LOOP} pathLength="1" className="uncover" /></mask>
        <path d={LOOP} className="trail" mask={`url(#${id})`} />
        <path d={PLANE} className="plane" style={{ offsetPath: `path('${LOOP}')` }} />
      </svg>
    </div>
  )
}

/** The same plane, leaving with a question or a correction. */
export const Fly = () => <svg className="fly" viewBox="0 0 120 40" aria-hidden="true"><path d="M2 34C30 36 62 32 92 14" className="trail" /><path d={PLANE} className="plane" transform="translate(100 10) rotate(-26) scale(.8)" /></svg>

/** Paper bits for the one moment worth celebrating. They fall once and are gone. */
export const Confetti = () => <div className="confetti" aria-hidden="true">{Array.from({ length: 44 }, (_, i) => {
  const n = (k: number) => { const x = Math.sin((i + 1) * k) * 43758.5; return x - Math.floor(x) }
  return <i key={i} style={{ left: `${n(12.9) * 100}%`, animationDelay: `${n(78.2) * 0.5}s`, animationDuration: `${1.7 + n(37.7)}s`, '--drift': `${(n(4.1) - 0.5) * 160}px`, '--turn': `${360 + n(9.4) * 720}deg` } as CSSProperties} />
})}</div>

/** Nothing left to do: a glass of chai. */
export const Chai = () => (
  <svg className="chai" viewBox="0 0 90 110" aria-hidden="true">
    <path d="M36 34c-6-8 6-12 0-22M52 34c-6-8 6-12 0-22" className="steam" />
    <path d="M22 54h46l-5 46H27z" className="tea" /><path d="M20 42h50l-7 60H27z" className="glass" /><path d="M31 42l4 60M45 42v60M59 42l-4 60" className="ridge" />
  </svg>
)
