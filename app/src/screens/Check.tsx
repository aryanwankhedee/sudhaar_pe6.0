import { SudhaarLogo } from '../logo'
import { useEffect, useState } from 'react'
import { FAIL_REASON, useStore, useT } from '../store'
import type { Application, Desk, Field, Outcome } from '../engine/types'
import { ALL_DESKS, FIELDS, asOfficerText } from '../engine/cases'
import { clarity, fieldOf } from '../engine/clarity'
import { decide } from '../engine/pipeline'
import { redact } from '../engine/assist'
import { TODAY } from '../engine/rules'
import { HOW_TO } from '../reader/problems'
import { withFindings } from '../reader/compose'
import { completion } from '../translate/suggest'
import { RemarkBox } from '../Remark'
import { Btn, Listen, RuleCard } from '../ui'

const EMPTY = { field: 'income_proof' as Field, remark: '', ref: '', desk: '', applied: '', returned: '', needBy: '', needFor: '' }
type Form = typeof EMPTY
type Set = (k: keyof Form) => (e: { target: { value: string } }) => void
const toCase = (f: Form) => ({ ref: f.ref, remark: f.remark, field: f.field, desk: f.desk === '' ? undefined : Number(f.desk) as Desk, applied: f.applied || undefined, returned: f.returned || undefined, needBy: f.needBy || undefined, needFor: f.needFor.trim() || undefined })

function useForm(via: Application['via']) {
  const { do: go } = useStore()
  const [f, setF] = useState<Form>(EMPTY), [tried, setTried] = useState(false)
  const set: Set = k => e => setF({ ...f, [k]: e.target.value })
  const submit = (found?: number[]) => {
    setTried(true)
    if (f.ref.trim() && f.remark.trim().length >= 3) return go({ t: 'add', via, form: { ...toCase(f), found } })
    // On a phone the empty field can be above or below the button that was pressed.
    setTimeout(() => document.querySelector<HTMLElement>('main [aria-invalid=true]')?.focus())
  }
  return { f, setF, set, submit, noRef: tried && !f.ref.trim(), noRemark: tried && f.remark.trim().length < 3 }
}
const onEnter = (submit: () => void) => (e: React.KeyboardEvent) => { if (e.key === 'Enter' && e.target instanceof HTMLInputElement) submit() }

const About = ({ f, set }: { f: Form; set: Set }) => {
  const { s } = useStore(), t = useT()
  return <><label htmlFor="add-field">{t('What is the remark about?', 'शेरा कशाबद्दल आहे?')}</label>
    <select id="add-field" value={f.field} onChange={set('field')}>{(Object.keys(FIELDS) as Field[]).map(k => <option key={k} value={k}>{FIELDS[k][s.lang]}</option>)}</select></>
}
const Ref = ({ f, set, bad }: { f: Form; set: Set; bad: boolean }) => {
  const t = useT()
  return <><label htmlFor="add-ref">{t('Application number', 'अर्ज क्रमांक')}</label>
    <input id="add-ref" value={f.ref} maxLength={40} autoComplete="off" aria-invalid={bad} onChange={set('ref')} />
    {bad && <p className="error" role="alert">{t('Enter the number on the receipt.', 'पावतीवरील क्रमांक लिहा.')}</p>}</>
}
const Dates = ({ f, set }: { f: Form; set: Set }) => {
  const { s } = useStore(), t = useT()
  return (
    <details className="more">
      <summary>{t('Add dates and the desk that returned it', 'तारखा आणि परत पाठवणारे कार्यालय जोडा')}</summary>
      <div className="date-form two-up">
        <label className="wide">{t('Returned by', 'कोणी परत पाठवला')}<select id="add-desk" value={f.desk} onChange={set('desk')}><option value="">{t('Not sure', 'माहीत नाही')}</option>{ALL_DESKS.map((d, i) => <option key={i} value={i}>{d[s.lang]}</option>)}</select></label>
        <label>{t('Applied on', 'अर्ज केल्याची तारीख')}<input type="date" id="add-applied" max={TODAY} value={f.applied} onChange={set('applied')} /></label>
        <label>{t('Returned on', 'परत आल्याची तारीख')}<input type="date" id="add-returned" max={TODAY} value={f.returned} onChange={set('returned')} /></label>
        <label>{t('Needed by', 'कधीपर्यंत हवे')}<input type="date" id="add-need" min={TODAY} value={f.needBy} onChange={set('needBy')} /></label>
        <label>{t('Needed for', 'कशासाठी हवे')}<input id="add-for" maxLength={60} value={f.needFor} onChange={set('needFor')} /></label>
      </div>
    </details>
  )
}

/** For an operator who fills this in many times a day. Nothing is read by AI until the applicant has agreed. */
export function AddForm({ via }: { via: Application['via'] }) {
  const t = useT(), { f, set, submit, noRef, noRemark } = useForm(via)
  return (
    <div className="add" role="group" onKeyDown={onEnter(submit)}>
      <Ref f={f} set={set} bad={noRef} />
      <About f={f} set={set} />
      <label htmlFor="add-remark">{t('Officer’s remark, exactly as written', 'अधिकाऱ्याचा शेरा, जसा लिहिला आहे तसाच')}</label>
      <RemarkBox id="add-remark" rows={3} value={f.remark} invalid={noRemark} write={v => set('remark')({ target: { value: v } })} />
      {noRemark && <p className="error" role="alert">{t('Copy the remark shown with the application.', 'अर्जावर दिलेला शेरा इथे लिहा.')}</p>}
      <Dates f={f} set={set} />
      <Btn id="add-go" onClick={() => submit()}>{t('Check the remark', 'शेरा तपासा')}</Btn>
      <p className="fine">{t('Leave out Aadhaar, phone and bank numbers.', 'आधार, फोन किंवा बँक खाते क्रमांक लिहू नका.')}</p>
    </div>
  )
}

const settled = (text: string) => text.trim().length > 2 ? text.trim() : ''

/** The first page opens with the form alone. Once a remark is typed, what it means slides in beside it. */
export function Check() {
  const { s } = useStore(), t = useT(), { f, setF, set, submit, noRef, noRemark } = useForm('online')
  const [read, setRead] = useState(''), [chosen, setChosen] = useState(false), [found, setFound] = useState<number[]>([])
  // Waits for a pause in typing, so the answer does not change under every letter.
  // A word that looks half typed gets longer, because half a word can point to the wrong answer.
  useEffect(() => { const w = setTimeout(() => { setRead(was => { const now = settled(f.remark); if (now !== was) setFound([]); return now }) }, /^\p{L}/u.test(completion(f.remark)) ? 2500 : 380); return () => clearTimeout(w) }, [f.remark])
  const write = (remark: string) => setF({ ...f, remark, field: chosen ? f.field : fieldOf(remark) ?? 'income_proof' })
  const o = read ? decide({ officer: asOfficerText(read), service: 'income_certificate', field: f.field, rules: s.rules, today: TODAY }) : undefined
  const go = () => submit(settled(f.remark) === read ? found : [])
  const next = !o || o.kind === 'withheld' ? t('Continue', 'पुढे') : o.kind === 'ask' ? t('Continue to your question', 'तुमच्या प्रश्नाकडे जा') : t('Continue to the correction', 'दुरुस्तीकडे जा')
  return (
    <div className={`check ${o ? 'open' : ''}`} onKeyDown={onEnter(go)}>
      <div className="remark-in">
        <label htmlFor="add-remark">{t('What did the officer write?', 'अधिकाऱ्याने काय लिहिले आहे?')}</label>
        <RemarkBox id="add-remark" rows={2} value={f.remark} invalid={noRemark} write={write} />
        {noRemark && <p className="error" role="alert">{t('Copy the remark shown with your application.', 'तुमच्या अर्जावर दिलेला शेरा इथे लिहा.')}</p>}
      </div>
      {o && <div className="live"><Live key={read + o.kind + f.field} text={read} o={o} hidden={redact(read) !== read} typing={settled(f.remark) !== read} found={found} tick={(i, on) => setFound(on ? [...found, i].sort() : found.filter(x => x !== i))} /></div>}
      <div className="rest">
        <About f={f} set={k => e => { setChosen(true); setFound([]); set(k)(e) }} />
        <Ref f={f} set={set} bad={noRef} />
        <Dates f={f} set={set} />
        <Btn id="add-go" onClick={go}>{next}</Btn>
        <p className="fine">{t('Leave out Aadhaar, phone and bank numbers.', 'आधार, फोन किंवा बँक क्रमांक लिहू नका.')}</p>
      </div>
    </div>
  )
}

function Live({ text, o, hidden, typing, found, tick }: { text: string; o: Outcome; hidden: boolean; typing: boolean; found: number[]; tick: (i: number, on: boolean) => void }) {
  const { s } = useStore(), t = useT(), said = clarity(text), part = fieldOf(text)
  const clear = o.kind === 'rule' || o.kind === 'explain', unread = o.kind === 'ask' && !!o.unread, known = o.kind === 'ask' && o.aiUsed && o.problem !== 'vague'
  const tells: [boolean, string][] = [
    // “Income proof” names no paper: the department’s checklist lists none for it.
    [clear || said.which || (!!part && part !== 'income_proof'), t('Which paper', 'कोणते कागदपत्र')],
    [clear || (!unread && (said.wrong || known)), t('What is wrong', 'काय चुकले आहे')],
    [clear, t('What to do', 'काय करायचे')],
  ]
  const how = clear ? HOW_TO[o.rule.action] ?? [] : [], lines = o.kind === 'ask' ? withFindings(o.lines, o.steps, found).lines : []
  return (
    <div className="answer" id="live" data-kind={o.kind} aria-live="polite" role="region" aria-label={t('What the remark means', 'शेऱ्याचा अर्थ')}>
      <SudhaarLogo />
      <header><span>{t('The remark', 'शेरा')}</span>{hidden && <span>{t('Numbers and names are kept from AI', 'क्रमांक आणि नावे AI ला दिली जात नाहीत')}</span>}</header>
      <blockquote>“{text}”</blockquote>
      <div className="rise">
        {o.kind !== 'withheld' && <ul className="tells" aria-label={t('What the remark tells you', 'शेऱ्यातून काय कळते')}>{tells.map(([yes, label]) => (
          <li key={label} className={yes ? 'yes' : 'no'}>
            <svg viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="9.5" /><path d={yes ? 'M6.5 11.4l3 3 6-6.6' : 'M7.6 7.6l6.8 6.8M14.4 7.6l-6.8 6.8'} /></svg>
            <b>{label}</b><span>{yes ? t('It says', 'सांगितले आहे') : t('Not said', 'सांगितलेले नाही')}</span>
          </li>
        ))}</ul>}
        {o.kind === 'ask' && <>
          <h2>{t('Ask the officer this', 'अधिकाऱ्याला हे विचारा')} <Listen text={lines.map(x => x.q[s.lang]).join(' ')} lang={s.lang} /></h2>
          <div className="your-question" id="live-question">{typing ? <span className="dots" aria-hidden="true"><i /><i /><i /></span> : lines.map(x => <p key={x.q.en}>{x.q[s.lang]}</p>)}</div>
          {unread && <p>{o.missing[s.lang]}</p>}
          {o.steps.length > 0 && <fieldset className="true-of-you">
            <legend>{t('Is any of this true?', 'यापैकी काही खरे आहे का?')}</legend>
            {o.steps.map((x, i) => <label className="tick" key={x.found.en}><input type="checkbox" id={`live-found-${i}`} checked={found.includes(i)} onChange={e => tick(i, e.target.checked)} /><span>{x.found[s.lang]}</span></label>)}
          </fieldset>}
        </>}
        {clear && <>
          <h2>{t('This can be corrected now', 'हे आता दुरुस्त करता येईल')}</h2>
          <RuleCard rule={o.rule} />
        </>}
        {o.kind === 'withheld' && <section className="withheld">
          <h2>{t('No advice is shown for this remark', 'या शेऱ्यासाठी सूचना दाखवलेली नाही')}</h2>
          <p>{FAIL_REASON[o.failed[0]][s.lang]}</p>
          <p>{t('You can send a question to the reviewing office instead.', 'त्याऐवजी तुम्ही तपासणी कार्यालयाला प्रश्न पाठवू शकता.')}</p>
        </section>}
        {how.length > 0 && <div className="first-steps">
          <h3>{t('How to do it', 'हे कसे करायचे')}</h3>
          <ol>{how.map(x => <li key={x.en}>{x[s.lang]}</li>)}</ol>
        </div>}
      </div>
    </div>
  )
}
