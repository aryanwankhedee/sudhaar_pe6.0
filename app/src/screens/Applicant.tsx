import { useState } from 'react'
import { SMS_TEXT, outcomeFor, useStore, useT } from '../store'
import type { Application, CaseId, Desk, Field, L } from '../engine/types'
import { ALL_DESKS, FIELDS, deskName, directOf, isTest } from '../engine/cases'
import { redact } from '../engine/assist'
import { norm } from '../engine/validate'
import { TODAY } from '../engine/rules'
import { COMMON } from '../data/remarks'
import { FieldPicture, ReturnedPaper } from '../art'
import { Btn, KeyDates, Notice, Officer, Tag, Timeline, Tracker, fmt, nextStep } from '../ui'
import { draftFor, Correction, Guidance, Issued, Question, Receipt, type Nav } from '../flows'

export function useNav(id: CaseId): Nav {
  const { do: go } = useStore()
  return {
    ask: () => { go({ t: 'usual', id, on: false }); go({ t: 'go', route: 'ask' }) },
    correct: () => { go({ t: 'usual', id, on: false }); go({ t: 'go', route: 'correct' }) },
    usual: () => { go({ t: 'usual', id, on: true }); go({ t: 'go', route: 'correct' }) },
  }
}

export function Status({ c }: { c: Application }) {
  const t = useT()
  if (c.stage === 'sent') return <Tag tone="navy">{t('Waiting for the officer’s reply', 'अधिकाऱ्याच्या उत्तराची प्रतीक्षा')}</Tag>
  if (c.stage === 'replied') return <Tag tone="amber">{t('The officer has replied', 'अधिकाऱ्याचे उत्तर आले आहे')}</Tag>
  if (c.stage === 'resubmitted') return <Tag tone="navy">{t(`With the ${deskName(c).en}`, `${deskName(c).mr} येथे तपासणी`)}</Tag>
  if (c.stage === 'issued') return <Tag tone="green">{t('Certificate issued', 'प्रमाणपत्र तयार आहे')}</Tag>
  return <Tag tone="rose">{t('Returned for correction', 'दुरुस्तीसाठी परत आला आहे')}</Tag>
}

/** The band at the top of every application page: which application, what to do now, and where it is. */
const Head = ({ title, more, id }: { title: string; more?: string; id: CaseId }) => {
  const { s, do: go } = useStore(), t = useT(), c = s.cases[id], main = s.route === 'application'
  return (
    <div className="band">
      <div className="wrap">
        <button type="button" className="back" onClick={() => go({ t: 'go', route: main ? 'home' : 'application' })}>{main ? t('All applications', 'सर्व अर्ज') : t(`Back to application ${c.ref}`, `अर्ज ${c.ref} कडे परत`)}</button>
        <p className="which-app">{t(`Application ${c.ref}`, `अर्ज ${c.ref}`)} <Status c={c} /></p>
        <h1>{title}</h1>
        {more && <p className="lead">{more}</p>}
        {main && <Tracker c={c} />}
      </div>
    </div>
  )
}

/** The three things that can happen to a remark, each shown on a real example. */
const ROUTES: { said: L; mark: L; get: L; result: L; why: L }[] = [
  { said: { en: 'Bottom edge cut off. Send the full page.', mr: 'खालची कडा कापली आहे. पूर्ण पान पाठवा.' }, mark: { en: 'Bottom edge cut off. Send the full page.', mr: 'खालची कडा कापली आहे. पूर्ण पान पाठवा.' }, get: { en: 'The remark is clear', mr: 'शेरा स्पष्ट आहे' }, result: { en: 'Upload a copy that shows the full page of the same document.', mr: 'त्याच कागदपत्राचे पूर्ण पान दिसेल अशी प्रत अपलोड करा.' }, why: { en: 'You see the approved instruction and the officer’s own words beside it.', mr: 'मंजूर सूचना आणि तिच्याशेजारी अधिकाऱ्याचे स्वतःचे शब्द दिसतात.' } },
  { said: { en: 'Income proof insufficient.', mr: 'उत्पन्नाचा पुरावा अपुरा आहे.' }, mark: { en: 'insufficient', mr: 'अपुरा' }, get: { en: 'The remark does not say enough', mr: 'शेऱ्यात पुरेशी माहिती नाही' }, result: { en: 'Can I send a clearer copy of this proof, or do you need a different document?', mr: 'याच कागदपत्राची स्पष्ट प्रत चालेल का? की वेगळे कागदपत्र हवे?' }, why: { en: 'You get a question to send. Sudhaar does not guess for the officer.', mr: 'पाठवण्यासाठी प्रश्न तयार मिळतो. सुधार अधिकाऱ्याच्या वतीने अंदाज लावत नाही.' } },
  { said: { en: 'C07: Attachment needs correction', mr: 'C07: Attachment needs correction' }, mark: { en: 'C07', mr: 'C07' }, get: { en: 'The rule is out of date', mr: 'नियमाची मुदत संपली आहे' }, result: { en: 'No advice is shown. You are taken to the office instead.', mr: 'कोणतीही सूचना दाखवली जात नाही. त्याऐवजी कार्यालयाशी संपर्क साधता येतो.' }, why: { en: 'An instruction that cannot be verified is held back.', mr: 'खात्री न झालेली सूचना रोखून ठेवली जाते.' } },
]

export function Home() {
  const { s, do: go } = useStore(), t = useT()
  const mine = Object.values(s.cases).filter(c => c.via === 'online' && !isTest(c.id)).reverse()
  const cut = (text: string, m: string) => { const i = text.indexOf(m); return <>{text.slice(0, i)}<mark>{m}</mark>{text.slice(i + m.length)}</> }
  return (
    <div className="home">
      <div className="hero">
        <div className="wrap">
          <div className="pitch">
            <h1>{t('Application sent back? Find out exactly what to fix.', 'अर्ज परत आला? नेमके काय दुरुस्त करायचे ते जाणून घ्या.')}</h1>
            <p>{t('For income certificates in Maharashtra. Copy the officer’s remark. You get the approved correction or, if the remark is unclear, a question ready to send to the officer.', 'महाराष्ट्रातील उत्पन्न प्रमाणपत्रासाठी. अधिकाऱ्याचा शेरा लिहा. मंजूर दुरुस्ती दिसेल किंवा शेरा अस्पष्ट असेल तर अधिकाऱ्याला पाठवण्यासाठी प्रश्न तयार मिळेल.')}</p>
            <div className="actions"><Btn kind="amber" id="begin" onClick={() => go({ t: 'go', route: 'start' })}>{t('Start with the remark', 'शेऱ्यापासून सुरुवात करा')}</Btn></div>
            <p className="fine">{t('No sign-in and no fee.', 'साइन इन किंवा शुल्क लागत नाही.')}</p>
          </div>
          <ReturnedPaper />
        </div>
      </div>
      <div className="wrap page-body">
        {mine.length > 0 && (
          <section className="block" id="mine">
            <h2>{t('Your applications', 'तुमचे अर्ज')}</h2>
            {s.examples && <p className="fine">{t('Includes example applications. IC-105 carries a wrong suggestion on purpose, to show how it is reported and withdrawn.', 'यात नमुना अर्ज आहेत. चूक कशी कळवायची आणि मागे घेतली जाते हे दाखवण्यासाठी IC-105 मध्ये मुद्दाम चुकीची सूचना ठेवली आहे.')}</p>}
            <ul className="list">
              {mine.map(c => (
                <li key={c.id}>
                  <button type="button" data-case={c.id} onClick={() => go({ t: 'scenario', id: c.id })}>
                    <span className="which"><b>{c.ref}</b><small>{c.proofType[s.lang]}</small></span>
                    <span className="todo"><b>{nextStep(c, outcomeFor(s, c.id), t).title}</b><q>{(c.reply?.text ?? c.remark).text}</q></span>
                    <Status c={c} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="block">
          <h2>{t('What you get for each kind of remark', 'कोणत्या शेऱ्यावर काय मिळते')}</h2>
          <ul className="routes">
            {ROUTES.map(r => (
              <li key={r.get.en}>
                <div><small>{t('The officer wrote', 'अधिकाऱ्याने लिहिले')}</small><p className="said">“{cut(r.said[s.lang], r.mark[s.lang])}”</p></div>
                <div><small>{r.get[s.lang]}</small><p className="got">{r.result[s.lang]}</p><p className="fine">{r.why[s.lang]}</p></div>
              </li>
            ))}
          </ul>
          <button type="button" className="text-link" onClick={() => go({ t: 'go', route: 'how' })}>{t('Try any remark and see how it is decided', 'कोणताही शेरा लिहा आणि निर्णय कसा होतो ते पाहा')}</button>
        </section>
        <section className="block">
          <h2>{t('Who checks your application', 'तुमचा अर्ज कोण तपासते')}</h2>
          <p>{t('Three desks at the tehsil office check the form, attachments and payment. Any of them can send it back with a remark. You correct it and it goes back for review.', 'तहसील कार्यालयातील तीन अधिकारी अर्ज, कागदपत्रे आणि शुल्क तपासतात. त्यांपैकी कोणीही शेरा देऊन अर्ज परत पाठवू शकते. तुम्ही दुरुस्ती केल्यावर तो पुन्हा तपासला जातो.')}</p>
          <Tracker />
        </section>
        <section className="block columns3">
          <div><h3>{t('Can’t do this alone?', 'एकट्याने जमत नाही?')}</h3><p>{t('A Seva Kendra operator can read the remark aloud and, with your permission, send your question.', 'सेवा केंद्रातील ऑपरेटर शेरा वाचून दाखवू शकतात आणि तुमच्या परवानगीने प्रश्न पाठवू शकतात.')}</p><button type="button" className="text-link" onClick={() => go({ t: 'go', route: 'assisted' })}>{t('Seva Kendra', 'सेवा केंद्र')}</button></div>
          <div><h3>{t('Taking too long?', 'खूप वेळ लागतोय?')}</h3><p>{t('The notified time is 15 days from a complete application. If it passes without a decision, you can appeal.', 'पूर्ण अर्ज मिळाल्यापासून 15 दिवसांची मुदत आहे. तोपर्यंत निर्णय न झाल्यास तुम्ही अपील करू शकता.')}</p><button type="button" className="text-link" onClick={() => go({ t: 'go', route: 'help' })}>{t('Help and your rights', 'मदत आणि तुमचे हक्क')}</button></div>
          <div><h3>{t('What does AI see?', 'AI ला काय दिसते?')}</h3><p>{t('Only the officer’s remark, with numbers and titled names removed. Never your documents, income or application number.', 'फक्त अधिकाऱ्याचा शेरा, तोही क्रमांक आणि नावे काढून. तुमची कागदपत्रे, उत्पन्न किंवा अर्ज क्रमांक कधीही नाही.')}</p><button type="button" className="text-link" onClick={() => go({ t: 'go', route: 'how' })}>{t('How it decides', 'निर्णय कसा होतो')}</button></div>
        </section>
      </div>
    </div>
  )
}

const PURPOSES: L[] = [
  { en: 'Scholarship', mr: 'शिष्यवृत्ती' }, { en: 'College or school admission', mr: 'महाविद्यालय किंवा शाळा प्रवेश' }, { en: 'Fee concession', mr: 'फीमध्ये सवलत' }, { en: 'Government scheme', mr: 'शासकीय योजना' },
]
const EMPTY = { field: '' as Field | '', remark: '', ref: '', desk: '', applied: '', returned: '', needBy: '', needFor: '' }
type Form = typeof EMPTY
const toCase = (f: Form) => ({ ref: f.ref, remark: f.remark, field: f.field || 'income_proof' as Field, desk: f.desk === '' ? undefined : Number(f.desk) as Desk, applied: f.applied || undefined, returned: f.returned || undefined, needBy: f.needBy || undefined, needFor: f.needFor.trim() || undefined })

/** One question on each page, then a page to check the answers. Everything typed here stays in this browser tab. */
export function Start() {
  const { s, do: go, top } = useStore(), t = useT()
  const [f, setF] = useState<Form>(EMPTY), [at, setAt] = useState(0), [tried, setTried] = useState(false), [checking, setChecking] = useState(false)
  const put = (p: Partial<Form>) => setF({ ...f, ...p }), LAST = 4
  const move = (n: number) => { setTried(false); setAt(n); top(); setTimeout(() => document.querySelector<HTMLElement>('.question h1')?.focus({ preventScroll: true })) }
  const next = () => {
    if ((at === 1 && f.remark.trim().length < 3) || (at === 2 && !f.ref.trim())) return setTried(true)
    if (at === LAST - 1) setChecking(true)
    move(checking ? LAST : at + 1)
  }
  const back = () => at === 0 ? go({ t: 'go', route: 'home' }) : checking && at < LAST ? move(LAST) : move(at - 1)
  const field = f.field || 'income_proof', typed = norm(f.remark), hidden = redact(f.remark) !== f.remark
  const common = COMMON[field].filter(x => norm(x) !== typed && (!typed || norm(x).includes(typed)))
  const h = (en: string, mr: string) => <h1 tabIndex={-1}>{t(en, mr)}</h1>
  const row = (label: string, value: string, to: number) => <div><dt>{label}</dt><dd>{value || <span className="fine">{t('Not given', 'दिलेले नाही')}</span>}</dd><button type="button" className="text-link" onClick={() => { setChecking(true); move(to) }}>{t('Change', 'बदला')}<span className="hide">: {label}</span></button></div>
  return (
    <div className="wrap question" onKeyDown={e => { if (e.key === 'Enter' && e.target instanceof HTMLInputElement) next() }}>
      <button type="button" className="back" onClick={back}>{t('Back', 'मागे')}</button>
      <div className="steps" role="img" aria-label={t(`Page ${at + 1} of ${LAST + 1}`, `${LAST + 1} पैकी ${at + 1} वे पान`)}>{Array.from({ length: LAST + 1 }, (_, i) => <i key={i} className={i <= at ? 'on' : ''} />)}</div>

      {at === 0 && <>
        {h('What is the remark about?', 'शेरा कशाबद्दल आहे?')}
        <p className="hint">{t('Look at the application on Aaple Sarkar. The remark is shown beside one part of it.', 'आपले सरकार पोर्टलवर अर्ज पाहा. शेरा अर्जाच्या एका भागाजवळ दिसतो.')}</p>
        <div className="pictures">{(Object.keys(FIELDS) as Field[]).map(k => <button type="button" key={k} data-field={k} aria-pressed={f.field === k} onClick={() => { setF({ ...f, field: k }); move(checking ? LAST : 1) }}><FieldPicture field={k} /><b>{FIELDS[k][s.lang]}</b></button>)}</div>
      </>}

      {at === 1 && <>
        {h('What did the officer write?', 'अधिकाऱ्याने काय लिहिले आहे?')}
        <label className="hint" htmlFor="add-remark">{t('Copy it exactly, even if it is short or has spelling mistakes.', 'छोटा असला किंवा चुका असल्या तरी जसा आहे तसाच लिहा.')}</label>
        <textarea id="add-remark" className="big-input" rows={3} maxLength={600} value={f.remark} aria-invalid={tried} onChange={e => put({ remark: e.target.value })} />
        {tried && f.remark.trim().length < 3 && <p className="error" role="alert">{t('Copy the remark shown with your application.', 'तुमच्या अर्जावर दिलेला शेरा इथे लिहा.')}</p>}
        {hidden && <Notice tone="navy" title={t('Personal details are kept from AI', 'वैयक्तिक माहिती AI ला दिली जात नाही')}><p>{t('Numbers, amounts and titled names in this remark are removed first.', 'या शेऱ्यातील क्रमांक, रकमा आणि ‘श्री’, ‘श्रीमती’ लावलेली नावे आधी काढली जातात.')}</p></Notice>}
        {common.length > 0 && <div className="common"><p>{t('Remarks people often get. Pick one if it is the same as yours.', 'नेहमी येणारे शेरे. तुमचा शेरा असाच असेल तर निवडा.')}</p>{common.slice(0, 6).map(x => <button type="button" key={x} onClick={() => put({ remark: x })}>{x}</button>)}</div>}
        <div className="actions"><Btn id="start-next" onClick={next}>{t('Continue', 'पुढे')}</Btn></div>
      </>}

      {at === 2 && <>
        {h('What is your application number?', 'तुमचा अर्ज क्रमांक काय आहे?')}
        <label className="hint" htmlFor="add-ref">{t('It is on your receipt. It keeps your question and the reply together.', 'तो पावतीवर असतो. त्यामुळे प्रश्न आणि उत्तर एकत्र राहतात.')}</label>
        <input id="add-ref" className="big-input" value={f.ref} maxLength={40} autoComplete="off" aria-invalid={tried} onChange={e => put({ ref: e.target.value })} />
        {tried && !f.ref.trim() && <p className="error" role="alert">{t('Enter the number on your receipt.', 'पावतीवरील क्रमांक लिहा.')}</p>}
        <fieldset className="desks"><legend>{t('Which desk returned it? Skip this if you are not sure.', 'कोणी परत पाठवला? माहीत नसेल तर सोडून द्या.')}</legend>
          {ALL_DESKS.map((d, i) => <label key={i} className="tick"><input type="radio" name="desk" id={`desk-${i}`} checked={f.desk === String(i)} onChange={() => put({ desk: String(i) })} />{d[s.lang]}</label>)}
        </fieldset>
        <div className="actions"><Btn id="start-next" onClick={next}>{t('Continue', 'पुढे')}</Btn></div>
      </>}

      {at === 3 && <>
        {h('Do you need it by a certain date?', 'प्रमाणपत्र ठरावीक तारखेपर्यंत हवे आहे का?')}
        <p className="hint">{t('You can skip this. The office sees urgent applications first.', 'हे सोडून देता येते. लवकर हवे असलेले अर्ज कार्यालयाला आधी दिसतात.')}</p>
        <div className="date-form two-up">
          <label>{t('Needed by', 'कधीपर्यंत हवे')}<input type="date" id="add-need" min={TODAY} value={f.needBy} onChange={e => put({ needBy: e.target.value })} /></label>
          <label>{t('Needed for', 'कशासाठी हवे')}<input id="add-for" maxLength={60} value={f.needFor} list="purposes" onChange={e => put({ needFor: e.target.value })} /><datalist id="purposes">{PURPOSES.map(p => <option key={p.en} value={p[s.lang]} />)}</datalist></label>
          <label>{t('Applied on', 'अर्ज केल्याची तारीख')}<input type="date" id="add-applied" max={TODAY} value={f.applied} onChange={e => put({ applied: e.target.value })} /></label>
          <label>{t('Returned on', 'परत आल्याची तारीख')}<input type="date" id="add-returned" max={TODAY} value={f.returned} onChange={e => put({ returned: e.target.value })} /></label>
        </div>
        <div className="actions"><Btn id="start-next" onClick={next}>{t('Continue', 'पुढे')}</Btn></div>
      </>}

      {at === LAST && <>
        {h('Check your answers', 'तुमची उत्तरे तपासा')}
        <dl className="answers">
          {row(t('Remark about', 'शेरा याबद्दल'), FIELDS[field][s.lang], 0)}
          {row(t('Officer’s remark', 'अधिकाऱ्याचा शेरा'), `“${f.remark.trim()}”`, 1)}
          {row(t('Application number', 'अर्ज क्रमांक'), f.ref.trim(), 2)}
          {row(t('Returned by', 'कोणी परत पाठवला'), f.desk === '' ? '' : ALL_DESKS[Number(f.desk)][s.lang], 2)}
          {row(t('Needed by', 'कधीपर्यंत हवे'), [f.needBy && fmt(f.needBy), f.needFor.trim()].filter(Boolean).join(', '), 3)}
        </dl>
        <div className="actions"><Btn id="add-go" onClick={() => go({ t: 'add', via: 'online', form: toCase(f) })}>{t('Show me what to do', 'काय करायचे ते दाखवा')}</Btn></div>
        <p className="fine">{t('This stays in this browser tab and is cleared when you close it.', 'ही माहिती फक्त या ब्राउझर टॅबमध्ये राहते आणि टॅब बंद केल्यावर पुसली जाते.')}</p>
      </>}
    </div>
  )
}

/** The same questions on one page, for an operator who fills them in many times a day. */
export function AddForm({ via }: { via: Application['via'] }) {
  const { s, do: go } = useStore(), t = useT()
  const [f, setF] = useState<Form>({ ...EMPTY, field: 'income_proof' }), [tried, setTried] = useState(false)
  const set = (k: keyof Form) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const noRef = tried && !f.ref.trim(), noRemark = tried && f.remark.trim().length < 3
  const submit = () => { setTried(true); if (f.ref.trim() && f.remark.trim().length >= 3) go({ t: 'add', via, form: toCase(f) }) }
  return (
    <div className="add" role="group" onKeyDown={e => { if (e.key === 'Enter' && e.target instanceof HTMLInputElement) submit() }}>
      <label htmlFor="add-ref">{t('Application number', 'अर्ज क्रमांक')}</label>
      <input id="add-ref" value={f.ref} maxLength={40} autoComplete="off" aria-invalid={noRef} onChange={set('ref')} />
      {noRef && <p className="error" role="alert">{t('Enter the number on the receipt.', 'पावतीवरील क्रमांक लिहा.')}</p>}
      <label htmlFor="add-field">{t('What is the remark about?', 'शेरा कशाबद्दल आहे?')}</label>
      <select id="add-field" value={f.field} onChange={set('field')}>{(Object.keys(FIELDS) as Field[]).map(k => <option key={k} value={k}>{FIELDS[k][s.lang]}</option>)}</select>
      <label htmlFor="add-remark">{t('Officer’s remark, exactly as written', 'अधिकाऱ्याचा शेरा, जसा लिहिला आहे तसाच')}</label>
      <textarea id="add-remark" rows={3} maxLength={600} value={f.remark} aria-invalid={noRemark} onChange={set('remark')} />
      {noRemark && <p className="error" role="alert">{t('Copy the remark shown with the application.', 'अर्जावर दिलेला शेरा इथे लिहा.')}</p>}
      <details className="more">
        <summary>{t('Add the desk and dates', 'कार्यालय आणि तारखा जोडा')}</summary>
        <div className="date-form two-up">
          <label>{t('Returned by', 'कोणी परत पाठवला')}<select id="add-desk" value={f.desk} onChange={set('desk')}><option value="">{t('Not sure', 'माहीत नाही')}</option>{ALL_DESKS.map((d, i) => <option key={i} value={i}>{d[s.lang]}</option>)}</select></label>
          <label>{t('Applied on', 'अर्ज केल्याची तारीख')}<input type="date" id="add-applied" max={TODAY} value={f.applied} onChange={set('applied')} /></label>
          <label>{t('Returned on', 'परत आल्याची तारीख')}<input type="date" id="add-returned" max={TODAY} value={f.returned} onChange={set('returned')} /></label>
          <label>{t('Needed by', 'कधीपर्यंत हवे')}<input type="date" id="add-need" min={TODAY} value={f.needBy} onChange={set('needBy')} /></label>
          <label className="wide">{t('Needed for', 'कशासाठी हवे')}<input id="add-for" maxLength={60} value={f.needFor} onChange={set('needFor')} /></label>
        </div>
      </details>
      <Btn id="add-go" onClick={submit}>{t('Check the remark', 'शेरा तपासा')}</Btn>
      <p className="fine">{t('Leave out Aadhaar, phone and bank numbers.', 'आधार, फोन किंवा बँक खाते क्रमांक लिहू नका.')}</p>
    </div>
  )
}

function Alerts({ c }: { c: Application }) {
  const { s, do: go } = useStore(), t = useT()
  if (c.stage === 'issued') return null
  return (
    <section className="alerts">
      <label className="tick"><input type="checkbox" id="sms" checked={!!c.sms} onChange={e => go({ t: 'sms', id: c.id, on: e.target.checked })} /><span>{t('SMS me when the office replies', 'कार्यालयाचे उत्तर आल्यावर मला SMS पाठवा')}</span></label>
      {c.sms && <p className="fine">“{SMS_TEXT[s.lang]}” {t('Nothing else is in the message, in case others use your phone.', 'फोन इतरांच्या हातात असू शकतो, म्हणून संदेशात यापेक्षा जास्त काही नसते.')}</p>}
    </section>
  )
}
const Side = ({ c }: { c: Application }) => {
  const { do: go } = useStore(), t = useT()
  return (
    <aside className="side">
      <KeyDates c={c} /><Alerts c={c} />
      <section><h2>{t('Going to an office or a Seva Kendra?', 'कार्यालयात किंवा सेवा केंद्रात जात आहात?')}</h2><button type="button" className="text-link" id="to-slip" onClick={() => go({ t: 'go', route: 'slip' })}>{t('Take a one-page slip with you', 'एका पानाची चिठ्ठी सोबत न्या')}</button></section>
      <Timeline id={c.id} />
    </aside>
  )
}

export function MyApplication({ id }: { id: CaseId }) {
  const { s } = useStore(), t = useT()
  const c = s.cases[id], nav = useNav(id), o = outcomeFor(s, id), step = nextStep(c, o, t)
  const quotes = o.kind === 'explain' && !o.bypassed && !c.reply?.direct ? o.quotes : []
  const compared = o.kind === 'explain' && o.bypassed && !c.reviewRef // shown side by side instead
  return (
    <>
      <Head id={id} title={step.title} more={step.more} />
      <div className="wrap page-body columns">
        <div className="stack">
          {c.stage === 'resubmitted' && <Receipt id={id} />}
          {c.stage === 'issued' && <Issued />}
          {!compared && <Officer text={c.remark} quotes={c.reply ? [] : quotes} />}
          {c.stage === 'replied' && <><Officer text={c.reply!.text} kind="reply" at={c.reply!.at} quotes={quotes} /><Guidance id={id} nav={nav} /></>}
          {c.stage === 'sent' && (
            <Notice tone="navy" title={t(`Your question is with the ${deskName(c).en}`, `तुमचा प्रश्न पाठवला आहे: ${deskName(c).mr}`)}>
              <p>“{c.sent!.text}”</p>
              <p className="fine">{t('The reply will appear here, on this application.', 'उत्तर इथेच, या अर्जावर दिसेल.')}</p>
              <Btn kind="link" onClick={nav.ask}>{t('See the question', 'प्रश्न पाहा')}</Btn>
            </Notice>
          )}
          {c.stage === 'returned' && <Guidance id={id} nav={nav} />}
        </div>
        <Side c={c} />
      </div>
    </>
  )
}

export function Ask({ id }: { id: CaseId }) {
  const { s } = useStore(), t = useT(), c = s.cases[id]
  return (
    <>
      <Head id={id} title={t('Ask the officer', 'अधिकाऱ्याला विचारा')} />
      <div className="wrap page-body columns">
        <div className="stack"><Officer text={c.remark} /><Question key={id} id={id} nav={useNav(id)} /></div>
        <Side c={c} />
      </div>
    </>
  )
}

export function Correct({ id }: { id: CaseId }) {
  const { s, do: go } = useStore(), t = useT(), c = s.cases[id]
  return (
    <>
      <Head id={id} title={t('Correct the application', 'अर्ज दुरुस्त करा')} />
      <div className="wrap page-body columns">
        <Correction key={id} id={id} nav={useNav(id)} back={() => go({ t: 'go', route: 'application' })} />
        <Side c={c} />
      </div>
    </>
  )
}

/** One page to carry or hand over. It repeats what is already on the application and adds nothing. */
export function Slip({ id, back }: { id: CaseId; back?: () => void }) {
  const { s } = useStore(), t = useT(), c = s.cases[id], o = outcomeFor(s, id), step = nextStep(c, o, t), direct = directOf(c)
  const reported = !!c.reviewRef && !c.reply
  const instruction = reported ? '' : direct ? step.title : o.kind === 'rule' || (o.kind === 'explain' && !o.bypassed) ? o.rule.instruction[s.lang] : ''
  return (
    <div className="slip-page">
      <div className="actions no-print"><Btn id="print" onClick={() => window.print()}>{t('Print this slip', 'ही चिठ्ठी प्रिंट करा')}</Btn>{back && <Btn kind="plain" onClick={back}>{t('Back', 'मागे')}</Btn>}</div>
      <article className="slip">
        <header><h1>{t('Correction slip', 'दुरुस्ती चिठ्ठी')}</h1><p>{t('Income certificate', 'उत्पन्न प्रमाणपत्र')}<br />{fmt(TODAY)}</p></header>
        <dl>
          <div><dt>{t('Application number', 'अर्ज क्रमांक')}</dt><dd className="number">{c.ref}</dd></div>
          <div><dt>{t('Remark about', 'शेरा याबद्दल')}</dt><dd>{c.proofType[s.lang]}</dd></div>
        </dl>
        <section><h2>{t('The officer wrote', 'अधिकाऱ्याने लिहिले')}</h2><p className="words">“{c.remark.text}”</p></section>
        {c.sent && <section><h2>{t('The applicant asked', 'अर्जदाराने विचारले')}</h2><p>“{c.sent.text}” <small>{c.sent.at}</small></p></section>}
        {c.reply && <section><h2>{t('The officer replied', 'अधिकाऱ्याने उत्तर दिले')}</h2><p className="words">“{c.reply.text.text}” <small>{c.reply.at}</small></p></section>}
        {instruction && <section className="do"><h2>{t('To do', 'काय करायचे')}</h2><p>{instruction}</p></section>}
        {!instruction && c.stage === 'returned' && <section className="do"><h2>{t('To ask at the office', 'कार्यालयात विचारा')}</h2><p>{o.kind === 'ask' ? (c.draft[s.lang] ?? draftFor(s, id)?.[s.lang]) : t('What exactly should be corrected?', 'नेमके काय दुरुस्त करायचे आहे?')}</p></section>}
        {(c.receipt || c.reviewRef) && <p>{[c.receipt, c.reviewRef].filter(Boolean).join(', ')}</p>}
        <section className="write"><h2>{t('For the office to write', 'कार्यालयाने लिहिण्यासाठी')}</h2><i /><i /><i /></section>
        <p className="fine">{t('Made with Sudhaar, an independent proposal. This is not a government receipt or an approval.', 'सुधार या स्वतंत्र प्रस्तावाद्वारे तयार केलेली. ही शासकीय पावती किंवा मंजुरी नाही.')}</p>
      </article>
    </div>
  )
}
