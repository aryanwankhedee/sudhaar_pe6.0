import { createPortal } from 'react-dom'
import { useEffect, useId, useState, type ReactNode } from 'react'
import type { CaseId, Check, L, Lang, OfficerText, Outcome, Rule } from './engine/types'
import { redact } from './engine/assist'
import { CHECK_NAMES, useStore, useT } from './store'

const PATHS = {
  home: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z',
  file: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  ask: 'M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12h5',
  people: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 20c0-4 3-6 6-6s6 2 6 6M16 11a3 3 0 1 0 0-6M17 14c3 0 5 2 5 6',
  shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM9 12l2 2 4-4',
  chart: 'M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3',
  stop: 'M8 3h8l5 5v8l-5 5H8l-5-5V8zM8 12h8',
  check: 'M5 12l5 5 9-10',
  cross: 'M6 6l12 12M18 6 6 18',
  flag: 'M6 21V4h11l-2 4 2 4H6',
  phone: 'M8 2h8v20H8zM11 19h2',
  lock: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  book: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM9 8h6M9 12h6',
  spark: 'M12 4v4M12 16v4M4 12h4M16 12h4M7 7l2 2M15 15l2 2M17 7l-2 2M9 15l-2 2',
}
export type IconName = keyof typeof PATHS
export const Icon = ({ n }: { n: IconName }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[n]} /></svg>
)

export const Btn = (p: { children: ReactNode; onClick: () => void; kind?: 'primary' | 'plain' | 'danger' | 'amber' | 'link'; icon?: IconName; disabled?: boolean; id?: string }) => (
  <button type="button" id={p.id} className={`btn ${p.kind ?? 'primary'}`} onClick={p.onClick} disabled={p.disabled}>
    {p.icon && <Icon n={p.icon} />}<span>{p.children}</span>
  </button>
)

export const Tag = ({ tone = 'navy', children }: { tone?: 'navy' | 'amber' | 'green' | 'rose' | 'grey'; children: ReactNode }) => (
  <span className={`tag ${tone}`}>{children}</span>
)

/** Stand-ins for people and systems that are not connected yet. They live in the preview tray, never in the page. */
export const Preview = ({ children, more }: { children: ReactNode; more?: boolean }) => {
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  useEffect(() => setSlot(document.getElementById(more ? 'preview-more' : 'preview-now')), [more])
  return slot && createPortal(children, slot)
}

export const Notice = ({ tone, icon, title, children }: { tone: 'rose' | 'green' | 'amber' | 'navy'; icon: IconName; title: ReactNode; children?: ReactNode }) => (
  <div className={`notice ${tone}`} role="status"><Icon n={icon} /><div><strong>{title}</strong>{children}</div></div>
)

/* ---- Three voices: officer, approved rule, AI. Each has its own label, shape and surface. ---- */

const highlight = (text: string, quotes: string[]) => {
  if (!quotes.length) return text
  const parts: ReactNode[] = []
  let rest = text
  quotes.forEach((q, i) => {
    const at = rest.toLowerCase().indexOf(q.toLowerCase())
    if (at < 0) return
    parts.push(rest.slice(0, at), <mark key={i}>{rest.slice(at, at + q.length)}</mark>)
    rest = rest.slice(at + q.length)
  })
  return [...parts, rest]
}

export function Officer({ text, kind = 'remark', at, quotes = [], big }: { text: OfficerText; kind?: 'remark' | 'reply'; at?: string; quotes?: string[]; big?: boolean }) {
  const t = useT(), { s } = useStore()
  const reading = s.lang === 'mr' || big ? text.reading.mr : ''
  return (
    <section className={`officer ${big ? 'big' : ''}`} aria-label={kind === 'reply' ? t('Officer’s reply', 'अधिकाऱ्याचे उत्तर') : t('Officer’s remark', 'अधिकाऱ्याचा शेरा')}>
      <header>
        <span>{kind === 'reply' ? t('Officer’s reply', 'अधिकाऱ्याचे उत्तर') : t('Officer’s remark', 'अधिकाऱ्याचा शेरा')}</span>
        {at && <small>{at}</small>}
      </header>
      <blockquote lang="en">“{highlight(text.text, quotes)}”</blockquote>
      {reading && (
        <p className="reading" lang="mr"><small>{t('Marathi reading, not the officer’s own wording', 'मराठी भाषांतर. हे अधिकाऱ्याचे मूळ शब्द नाहीत')}</small>{reading}</p>
      )}
    </section>
  )
}

export function RuleCard({ rule }: { rule: Rule }) {
  const t = useT(), { s } = useStore()
  return (
    <section className="rule-card">
      <header><Icon n="book" /><span>{t('Approved instruction', 'मंजूर सूचना')}</span></header>
      <p className="instruction">{rule.instruction[s.lang]}</p>
      <dl className="facts">
        <div><dt>{t('Rule', 'नियम')}</dt><dd>{rule.id}, {t('version', 'आवृत्ती')} {rule.version}</dd></div>
        <div><dt>{t('Source', 'स्रोत')}</dt><dd>{rule.source.ref}, {fmt(rule.source.date)}</dd></div>
        <div><dt>{t('In force', 'लागू कालावधी')}</dt><dd>{fmt(rule.effective)} {rule.expiry ? `${t('to', 'ते')} ${fmt(rule.expiry)}` : t('onwards, no end date', 'पासून, शेवटची तारीख नाही')}</dd></div>
        <div><dt>{t('Approval', 'मंजुरी')}</dt><dd>{t('Revenue reviewer', 'महसूल परीक्षक')}</dd></div>
      </dl>
    </section>
  )
}

export function AiCard({ title, children }: { title: string; children: ReactNode }) {
  const t = useT()
  return (
    <section className="ai-card">
      <header><Icon n="spark" /><span>{title}</span><Tag tone="grey">{t('AI-generated. Not from the officer', 'AI ने तयार केले. हे अधिकाऱ्याचे म्हणणे नाही')}</Tag></header>
      {children}
    </section>
  )
}

export const fmt = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return `${d} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]} ${y}`
}

/* ---- Showing why the system did or did not act ---- */

export function Decision({ o, reply }: { o: Outcome; reply?: boolean }) {
  const t = useT()
  const text = {
    rule: t('Known approved rule found. Fixed guidance used. AI was not needed.', 'मंजूर नियम सापडला. ठरलेली सूचना वापरली. AI ची गरज नव्हती.'),
    explain: reply
      ? t('The reply is clear. AI explained it and a current rule supports the correction.', 'उत्तर स्पष्ट आहे. AI ने त्याचा अर्थ सांगितला. ही दुरुस्ती सध्याच्या नियमात बसते.')
      : t('The remark is clear. AI explained it and a current rule supports the correction.', 'शेरा स्पष्ट आहे. AI ने त्याचा अर्थ सांगितला. ही दुरुस्ती सध्याच्या नियमात बसते.'),
    ask: t('The remark is unclear. We drafted a question instead of guessing.', 'शेरा अस्पष्ट आहे. अंदाज न लावता आम्ही प्रश्नाचा मसुदा तयार केला.'),
    withheld: t('A rule check failed. The suggestion is withheld.', 'नियम पडताळणीत टिकला नाही. म्हणून सूचना दाखवलेली नाही.'),
  }[o.kind]
  return <p className={`decision is-${o.kind}`}><Icon n={o.kind === 'withheld' ? 'stop' : o.kind === 'ask' ? 'ask' : 'shield'} />{text}</p>
}

export function Checks({ checks, open }: { checks: Check[]; open?: boolean }) {
  const t = useT(), { s } = useStore()
  const failed = checks.filter(c => !c.pass).length
  return (
    <details className="more" open={open}>
      <summary>{t('How the rule was checked', 'नियम कसा तपासला')} <small>{failed ? t(`${failed} failed`, `${failed} अयशस्वी`) : t(`${checks.length} checks`, `${checks.length} तपासण्या`)}</small></summary>
      <ul className="checks">
        {checks.map(c => (
          <li key={c.id} className={c.bypassed ? 'off' : c.pass ? 'pass' : 'fail'}>
            <Icon n={c.pass && !c.bypassed ? 'check' : 'cross'} />{CHECK_NAMES[c.id][s.lang]}
            <b>{c.bypassed ? t('Did not run', 'तपासणी झाली नाही') : c.pass ? t('Passed', 'यशस्वी') : t('Failed', 'अयशस्वी')}</b>
          </li>
        ))}
      </ul>
      <p className="fine">{t('Fixed program rules make these checks. The AI cannot approve its own answer.', 'या तपासण्या ठरलेल्या प्रोग्राम नियमांनी होतात. AI स्वतःचे उत्तर मंजूर करू शकत नाही.')}</p>
    </details>
  )
}

export function ModelInput({ remark, used }: { remark: string; used: boolean }) {
  const t = useT()
  return (
    <details className="more">
      <summary>{t('What the AI receives', 'AI ला कोणती माहिती दिली जाते')} <small>{used ? t('Remark text only', 'फक्त शेऱ्याचा मजकूर') : t('Nothing, AI not used', 'काहीही नाही, AI वापरले नाही')}</small></summary>
      {used && <p className="model-input" lang="en">{redact(remark)}</p>}
      <p className="fine">{used
        ? t('Numbers, amounts, references and names with a title are removed first. Application number, identity details, income and uploads are never included. Inputs are to be discarded after use and never used for training.', 'आधी क्रमांक, रकमा, संदर्भ आणि ‘श्री’, ‘श्रीमती’ लावलेली नावे काढली जातात. अर्ज क्रमांक, ओळख, उत्पन्न आणि अपलोड केलेली कागदपत्रे कधीही दिली जात नाहीत. वापरानंतर ही माहिती पुसली जाईल आणि AI ला शिकवण्यासाठी वापरली जाणार नाही.')
        : t('A known code goes straight to the approved rule.', 'ठरलेला कोड थेट मंजूर नियमाशी जोडला जातो.')}</p>
    </details>
  )
}

export function Timeline({ id }: { id: CaseId }) {
  const { s } = useStore(), t = useT()
  return (
    <section className="timeline" aria-label={t('What has happened', 'आतापर्यंत काय झाले')}>
      <h2>{t('What has happened', 'आतापर्यंत काय झाले')}</h2>
      <ol>{s.cases[id].timeline.map((e, i) => <li key={i} className={e.by}><span>{e.text[s.lang]}</span><small>{e.at}</small></li>)}</ol>
    </section>
  )
}

/** Drawn pages. These are illustrations, never real or inspected files. */
export function Page({ kind, label }: { kind: 'cut' | 'blurred' | 'plain' | 'full' | 'other'; label: string }) {
  const id = useId(), t = useT()
  const rows = kind === 'other' ? [52, 66, 80, 94] : [52, 64, 76, 88, 100, 112, 124, 136]
  return (
    <figure className="page">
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
            {kind === 'other' ? <circle cx="75" cy="146" r="24" className="seal" /> : <><rect x="20" y="152" width="48" height="4" className="line" /><circle cx="116" cy="164" r="13" className="seal" /><rect x="20" y="172" width="38" height="5" className="strong" /></>}
          </g>
        </g>
        {kind === 'cut' && <text x="75" y="174" textAnchor="middle" className="gone-text">{t('missing', 'दिसत नाही')}</text>}
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  )
}

/* ---- Report a wrong suggestion ---- */

export function ReportButton({ id, viaOperator = false, big }: { id: CaseId; viaOperator?: boolean; big?: boolean }) {
  const { do: go } = useStore()
  return (
    <button type="button" className={big ? 'btn danger wide' : 'btn link'} onClick={() => go({ t: 'report', id, viaOperator })}>
      <Icon n="flag" /><span>This looks wrong. Ask for review. <span lang="mr">/ चूक कळवा</span></span>
    </button>
  )
}

const REASONS: L[] = [
  { en: 'The officer did not ask for this', mr: 'अधिकाऱ्याने हे मागितलेले नाही' },
  { en: 'It would cost me money', mr: 'यासाठी मला खर्च येईल' },
  { en: 'I was told something different', mr: 'मला वेगळेच सांगितले होते' },
]
export function ReportReceipt({ id }: { id: CaseId }) {
  const { s, do: go } = useStore(), t = useT()
  const inc = s.incidents.find(i => i.ref === s.cases[id].reviewRef)
  const [reason, setReason] = useState(''), [spent, setSpent] = useState(false)
  if (!inc) return null
  return (
    <section className="report" aria-live="polite">
      <header><Icon n="check" /><h2>{t('Your report is recorded', 'तुम्ही कळवलेली चूक नोंदवली आहे')}</h2></header>
      <p className="ref"><small>{t('Review reference', 'संदर्भ क्रमांक')}</small><strong>{inc.ref}</strong></p>
      <div className="disputed">
        <small>{t('Do not act on this suggestion', 'या सूचनेनुसार काही करू नका')}</small>
        <s>{inc.disputed[s.lang]}</s>
        <span>{inc.ruleId === 'RULE-07' ? t('The officer’s remark does not ask for this.', 'अधिकाऱ्याच्या शेऱ्यात हे मागितलेले नाही.') : t('Compare it with the officer’s words before you do anything.', 'काहीही करण्यापूर्वी अधिकाऱ्याच्या शब्दांशी तुलना करा.')}</span>
      </div>
      <ul className="plain">
        <li>{t('You can still correct your application in the usual way.', 'तुम्ही नेहमीच्या पद्धतीने अर्ज दुरुस्त करू शकता.')}</li>
        <li>{t('Asking for review does not extend a deadline.', 'चूक कळवल्याने मुदत वाढत नाही.')}</li>
        <li>{t('A Revenue reviewer aims to confirm the fix within one working day.', 'महसूल परीक्षक एका कामकाजाच्या दिवसात चूक दुरुस्त झाल्याची खात्री करण्याचा प्रयत्न करतील.')}</li>
      </ul>
      {inc.reason === undefined ? (
        <fieldset className="reason">
          <legend>{t('Tell the reviewer why (optional)', 'कारण सांगा (हवे असल्यास)')}</legend>
          <div className="chips">
            {REASONS.map(r => <button type="button" key={r.en} aria-pressed={reason === r[s.lang]} onClick={() => setReason(r[s.lang])}>{r[s.lang]}</button>)}
          </div>
          <label htmlFor={`why-${id}`}>{t('Or write it in your own words', 'किंवा तुमच्या शब्दांत लिहा')}</label>
          <input id={`why-${id}`} value={reason} onChange={e => setReason(e.target.value)} />
          <label className="tick"><input type="checkbox" id={`spent-${id}`} checked={spent} onChange={e => setSpent(e.target.checked)} />{t('I have already spent money or acted on this', 'मी आधीच खर्च केला आहे किंवा त्यानुसार काही केले आहे')}</label>
          <Btn kind="plain" disabled={!reason.trim() && !spent} onClick={() => go({ t: 'reason', ref: inc.ref, reason: reason.trim() || t('No reason given', 'कारण दिले नाही'), spent })}>{t('Add to my report', 'हे कारण जोडा')}</Btn>
        </fieldset>
      ) : <p className="fine">{t('Reason added:', 'जोडलेले कारण:')} {inc.reason}</p>}
    </section>
  )
}

export const LangSwitch = ({ value, onChange, label }: { value: Lang; onChange: (l: Lang) => void; label: string }) => (
  <div className="seg" role="group" aria-label={label}>
    <button type="button" aria-pressed={value === 'en'} onClick={() => onChange('en')} lang="en">English</button>
    <button type="button" aria-pressed={value === 'mr'} onClick={() => onChange('mr')} lang="mr">मराठी</button>
  </div>
)
