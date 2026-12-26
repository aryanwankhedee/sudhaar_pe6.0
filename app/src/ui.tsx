import { useId, useState, type ReactNode } from 'react'
import type { Application, CaseId, Check, Field, L, Lang, OfficerText, Outcome, Rule } from './engine/types'
import { redact } from './engine/assist'
import { ALL_DESKS, NOTIFIED_DAYS, daysBetween } from './engine/cases'
import { TODAY } from './engine/rules'
import { CHECKLIST, INCOME_NOTE } from './service'
import { CHECK_NAMES, useStore, useT } from './store'

export const Btn = (p: { children: ReactNode; onClick: () => void; kind?: 'primary' | 'plain' | 'danger' | 'amber' | 'link'; disabled?: boolean; id?: string }) => (
  <button type="button" id={p.id} className={`btn ${p.kind ?? 'primary'}`} onClick={p.onClick} disabled={p.disabled}>
    <span>{p.children}</span>
  </button>
)

export const Tag = ({ tone = 'navy', children }: { tone?: 'navy' | 'amber' | 'green' | 'rose' | 'grey'; children: ReactNode }) => (
  <span className={`tag ${tone}`}>{children}</span>
)

export const Notice = ({ tone, title, children }: { tone: 'rose' | 'green' | 'amber' | 'navy'; title: ReactNode; children?: ReactNode }) => (
  <div className={`notice ${tone}`} role="status"><strong>{title}</strong>{children}</div>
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
  const marathi = /[\u0900-\u097F]/.test(text.text)
  const reading = marathi ? (s.lang === 'en' ? text.reading.en : '') : s.lang === 'mr' || big ? text.reading.mr : ''
  return (
    <section className={`officer ${big ? 'big' : ''}`} aria-label={kind === 'reply' ? t('Officer’s reply', 'अधिकाऱ्याचे उत्तर') : t('Officer’s remark', 'अधिकाऱ्याचा शेरा')}>
      <header>
        <span>{kind === 'reply' ? t('Officer’s reply', 'अधिकाऱ्याचे उत्तर') : t('Officer’s remark', 'अधिकाऱ्याचा शेरा')}</span>
        {at && <small>{at}</small>}
      </header>
      <blockquote lang={marathi ? 'mr' : 'en'}>“{highlight(text.text, quotes)}”</blockquote>
      {reading && (
        <p className="reading" lang={marathi ? 'en' : 'mr'}><small>{marathi ? 'English reading, not the officer’s own wording' : t('Marathi reading, not the officer’s own wording', 'मराठी भाषांतर. हे अधिकाऱ्याचे मूळ शब्द नाहीत')}</small>{reading}</p>
      )}
    </section>
  )
}

export function RuleCard({ rule }: { rule: Rule }) {
  const t = useT(), { s } = useStore()
  return (
    <section className="rule-card">
      <h3>{t('Approved instruction', 'मंजूर सूचना')}</h3>
      <p className="instruction">{rule.instruction[s.lang]}</p>
      <p className="fine">
        {rule.id}, {t('version', 'आवृत्ती')} {rule.version}. {t('Source', 'स्रोत')}: {rule.source.ref}, {fmt(rule.source.date)}.{' '}
        {t('In force', 'लागू')} {rule.expiry ? <>{fmt(rule.effective)} {t('to', 'ते')} {fmt(rule.expiry)}</> : <>{fmt(rule.effective)} {t('onwards', 'पासून')}</>}.{' '}
        {t('Starter rule, to be replaced by the department’s own.', 'हा सुरुवातीचा नियम आहे. त्याजागी विभागाचा स्वतःचा नियम येईल.')}
      </p>
    </section>
  )
}

export function AiCard({ title, children }: { title: string; children: ReactNode }) {
  const t = useT()
  return (
    <section className="ai-card">
      <h3>{title}</h3>
      {children}
      <p className="fine">{t('Written by AI, not by the officer.', 'हे AI ने लिहिले आहे, अधिकाऱ्याने नाही.')}</p>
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
  if (o.kind === 'withheld') return null // the withheld section explains itself
  const text = {
    rule: t('This remark uses a standard code, so you see the approved instruction for it. AI was not used.', 'या शेऱ्यात ठरलेला कोड आहे, म्हणून त्यासाठीची मंजूर सूचना दाखवली आहे. AI वापरलेले नाही.'),
    explain: reply
      ? t('The reply says what to correct, and a current rule supports it.', 'काय दुरुस्त करायचे हे उत्तरात सांगितले आहे आणि ते सध्याच्या नियमात बसते.')
      : t('The remark says what to correct, and a current rule supports it.', 'काय दुरुस्त करायचे हे शेऱ्यात सांगितले आहे आणि ते सध्याच्या नियमात बसते.'),
    ask: t('This remark does not say what to correct. You can ask the officer who reviewed your application.', 'काय दुरुस्त करायचे हे या शेऱ्यात सांगितलेले नाही. तुमचा अर्ज तपासणाऱ्या अधिकाऱ्याला तुम्ही विचारू शकता.'),
  }[o.kind]
  return <p className="decision">{text}</p>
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
            {CHECK_NAMES[c.id][s.lang]}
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
      <h2>{t('History', 'आतापर्यंत काय झाले')}</h2>
      <ol>{s.cases[id].timeline.map((e, i) => <li key={i}><small>{e.at}</small>{e.text[s.lang]}</li>)}</ol>
    </section>
  )
}

/** The published route of an application, with the point it has reached. */
export function Tracker({ c }: { c?: Application }) {
  const t = useT(), { s } = useStore()
  type Node = { label: string; note?: string; state: 'done' | 'back' | 'now' | 'next' }
  const known = !c || c.deskKnown
  const stops = known ? ALL_DESKS.map(d => d[s.lang]) : [t('Tehsil office', 'तहसील कार्यालय')]
  const at = !c ? -1 : known ? c.desk : 0
  const note = !c ? undefined : c.stage === 'returned' ? t('Returned here', 'इथून परत आला') : c.stage === 'sent' ? t('Has your question', 'तुमचा प्रश्न यांच्याकडे आहे') : c.stage === 'replied' ? t('Replied to you', 'उत्तर दिले') : t('Checking now', 'तपासणी सुरू आहे')
  const nodes: Node[] = [
    { label: t('You applied', 'तुम्ही अर्ज केला'), state: c ? 'done' : 'next' },
    ...stops.map((label, i): Node => !c ? { label, state: 'next' } : c.stage === 'issued' || i < at ? { label, state: 'done' } : i > at ? { label, state: 'next' }
      : { label, note, state: c.stage === 'returned' ? 'back' : 'now' }),
    { label: t('Certificate', 'प्रमाणपत्र'), note: c?.stage === 'issued' ? t('Issued', 'तयार आहे') : undefined, state: c?.stage === 'issued' ? 'done' : 'next' },
  ]
  return (
    <ol className={`tracker ${c ? '' : 'plain-route'}`} aria-label={t('Where the application is', 'अर्ज कुठे आहे')}>
      {nodes.map((n, i) => <li key={i} className={n.state} aria-current={n.state === 'back' || n.state === 'now' ? 'step' : undefined}><b>{n.label}</b>{n.note && <small>{n.note}</small>}</li>)}
    </ol>
  )
}

/** Dates are optional. They show how long it has taken and what the certificate is needed for. */
export function KeyDates({ c }: { c: Application }) {
  const t = useT(), { do: go } = useStore()
  const [edit, setEdit] = useState(false)
  const left = c.needBy ? daysBetween(TODAY, c.needBy) : undefined
  const age = c.applied ? daysBetween(c.applied, TODAY) : undefined
  const set = (patch: Partial<Application>) => go({ t: 'details', id: c.id, patch })
  const input = (id: string, label: string, value: string | undefined, key: 'applied' | 'returned' | 'needBy', max?: string, min?: string) =>
    <label>{label}<input type="date" id={id} value={value ?? ''} max={max} min={min} onChange={e => set({ [key]: e.target.value || undefined })} /></label>
  const over = age !== undefined && age > NOTIFIED_DAYS && c.stage !== 'issued'
  return (
    <section className="dates">
      <h2>{t('Dates', 'तारखा')}</h2>
      {edit ? (
        <div className="date-form">
          {input('d-applied', t('Applied on', 'अर्ज केल्याची तारीख'), c.applied, 'applied', TODAY)}
          {input('d-returned', t('Returned on', 'परत आल्याची तारीख'), c.returned, 'returned', TODAY)}
          {input('d-need', t('Needed by', 'कधीपर्यंत हवे'), c.needBy, 'needBy', undefined, TODAY)}
          <label>{t('Needed for', 'कशासाठी हवे')}<input id="d-for" value={c.needFor ?? ''} onChange={e => set({ needFor: e.target.value || undefined })} /></label>
          <Btn kind="plain" onClick={() => setEdit(false)}>{t('Done', 'झाले')}</Btn>
        </div>
      ) : (
        <>
          {left !== undefined && <p className={left <= 7 ? 'urgent' : ''}><b>{left < 0 ? t('The date you needed it by has passed', 'हवी असलेली तारीख उलटली आहे') : left === 0 ? t('Needed today', 'आजच हवे आहे') : t(`Needed in ${left} ${left === 1 ? 'day' : 'days'}`, `${left} दिवसांत हवे आहे`)}</b>{c.needFor ? <><br />{t('For', 'यासाठी')}: {c.needFor}</> : null}</p>}
          {age !== undefined && <p>{t(`${age} ${age === 1 ? 'day' : 'days'} since you applied.`, `अर्ज करून ${age} दिवस झाले.`)} <span className="fine">{t(`The notified service time is ${NOTIFIED_DAYS} days, counted from a complete application.`, `पूर्ण अर्ज मिळाल्यापासून ${NOTIFIED_DAYS} दिवसांत सेवा देणे अपेक्षित आहे.`)}</span></p>}
          {over && <Btn kind="link" onClick={() => go({ t: 'go', route: 'help' })}>{t('What you can do about a delay', 'उशीर झाल्यास काय करता येईल')}</Btn>}
          {c.stage !== 'issued' && <Btn kind="link" id="edit-dates" onClick={() => setEdit(true)}>{c.applied || c.needBy ? t('Change dates', 'तारखा बदला') : t('Add the dates', 'तारखा जोडा')}</Btn>}
        </>
      )}
    </section>
  )
}

export function Checklist({ field }: { field: Field }) {
  const t = useT(), { s } = useStore(), list = CHECKLIST[field]
  if (field !== 'income_proof' && !list) return null
  return (
    <details className="more">
      <summary>{t('What the department’s checklist says', 'विभागाच्या यादीत काय दिले आहे')}</summary>
      {list ? <div><p>{list.rule[s.lang]}:</p><ul className="plain two">{list.items.map(i => <li key={i.en}>{i[s.lang]}</li>)}</ul></div> : <p>{INCOME_NOTE[s.lang]}</p>}
    </details>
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
      <span>This looks wrong. Ask for review. <span className="nowrap" lang="mr">/ चूक कळवा</span></span>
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
      <h2>{t('Your report is recorded', 'तुम्ही कळवलेली चूक नोंदवली आहे')}</h2>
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
          <div>
            {REASONS.map(r => <label className="tick" key={r.en}><input type="radio" name={`why-${id}`} checked={reason === r[s.lang]} onChange={() => setReason(r[s.lang])} />{r[s.lang]}</label>)}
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
