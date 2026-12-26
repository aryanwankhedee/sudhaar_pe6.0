import { useState } from 'react'
import { SMS_TEXT, outcomeFor, useStore, useT } from '../store'
import type { Application, CaseId, Desk, Field } from '../engine/types'
import { ALL_DESKS, FIELDS, deskName } from '../engine/cases'
import { TODAY } from '../engine/rules'
import { Btn, KeyDates, Notice, Officer, Tag, Timeline, Tracker } from '../ui'
import { Correction, Guidance, Issued, Question, Receipt, type Nav } from '../flows'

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

const Head = ({ title, id }: { title: string; id: CaseId }) => {
  const { s, do: go } = useStore(), t = useT(), c = s.cases[id]
  return (
    <>
      <div className="head">
        <button type="button" className="text-link" onClick={() => go({ t: 'go', route: s.route === 'application' ? 'home' : 'application' })}>{s.route === 'application' ? t('All applications', 'सर्व अर्ज') : t(`Back to application ${c.ref}`, `अर्ज ${c.ref} कडे परत`)}</button>
        <h1>{title}</h1>
        <p>{t('Income certificate', 'उत्पन्न प्रमाणपत्र')}. {t('Remark about', 'शेरा याबद्दल')}: {c.proofType[s.lang]} <Status c={c} /></p>
      </div>
      <Tracker c={c} />
    </>
  )
}

export function Home() {
  const { s, do: go } = useStore(), t = useT()
  const mine = Object.values(s.cases).filter(c => c.via === 'online')
  return (
    <div className="home">
      <div className="hero">
        <div className="wrap">
          <div className="pitch">
            <h1>{t('Income certificate application sent back?', 'उत्पन्न प्रमाणपत्राचा अर्ज परत आला?')}</h1>
            <p>{t('Enter the officer’s remark to see the approved correction. If the remark does not say enough, you can ask the officer from here.', 'अधिकाऱ्याचा शेरा लिहा आणि मंजूर दुरुस्ती पाहा. शेऱ्यात पुरेशी माहिती नसेल तर इथूनच अधिकाऱ्याला विचारा.')}</p>
            <p>{t('You correct the same application and send it back for review.', 'तोच अर्ज दुरुस्त करून पुन्हा तपासणीसाठी पाठवता येतो.')}</p>
          </div>
          <AddForm via="online" />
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
                    <q>{(c.reply?.text ?? c.remark).text}</q>
                    <Status c={c} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="block">
          <h2>{t('Who checks your application', 'तुमचा अर्ज कोण तपासते')}</h2>
          <p>{t('Three desks at the tehsil office check the form, attachments and payment. Any of them can send it back with a remark. You correct it and it goes back for review.', 'तहसील कार्यालयातील तीन अधिकारी अर्ज, कागदपत्रे आणि शुल्क तपासतात. त्यांपैकी कोणीही शेरा देऊन अर्ज परत पाठवू शकते. तुम्ही दुरुस्ती केल्यावर तो पुन्हा तपासला जातो.')}</p>
          <Tracker />
        </section>
        <section className="block columns3">
          <div><h3>{t('Can’t do this alone?', 'एकट्याने जमत नाही?')}</h3><p>{t('A Seva Kendra operator can read the remark aloud and, with your permission, send your question.', 'सेवा केंद्रातील ऑपरेटर शेरा वाचून दाखवू शकतात आणि तुमच्या परवानगीने प्रश्न पाठवू शकतात.')}</p><button type="button" className="text-link" onClick={() => go({ t: 'go', route: 'assisted' })}>{t('Seva Kendra', 'सेवा केंद्र')}</button></div>
          <div><h3>{t('Taking too long?', 'खूप वेळ लागतोय?')}</h3><p>{t('The notified time is 15 days from a complete application. If it passes without a decision, you can appeal.', 'पूर्ण अर्ज मिळाल्यापासून 15 दिवसांची मुदत आहे. तोपर्यंत निर्णय न झाल्यास तुम्ही अपील करू शकता.')}</p><button type="button" className="text-link" onClick={() => go({ t: 'go', route: 'help' })}>{t('Help and your rights', 'मदत आणि तुमचे हक्क')}</button></div>
          <div><h3>{t('What does AI see?', 'AI ला काय दिसते?')}</h3><p>{t('Only the officer’s remark, with numbers and titled names removed. Never your documents, income or application number.', 'फक्त अधिकाऱ्याचा शेरा, तोही क्रमांक आणि नावे काढून. तुमची कागदपत्रे, उत्पन्न किंवा अर्ज क्रमांक कधीही नाही.')}</p></div>
        </section>
      </div>
    </div>
  )
}

/** Used online and at a Seva Kendra. Everything typed here stays in this browser tab. */
export function AddForm({ via }: { via: Application['via'] }) {
  const { s, do: go } = useStore(), t = useT()
  const [f, setF] = useState({ ref: '', remark: '', field: 'income_proof' as Field, desk: '', applied: '', returned: '', needBy: '', needFor: '' })
  const [tried, setTried] = useState(false)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const noRef = tried && !f.ref.trim(), noRemark = tried && f.remark.trim().length < 3
  const submit = () => {
    setTried(true)
    if (!f.ref.trim() || f.remark.trim().length < 3) return
    go({ t: 'add', via, form: { ref: f.ref, remark: f.remark, field: f.field, desk: f.desk === '' ? undefined : Number(f.desk) as Desk, applied: f.applied || undefined, returned: f.returned || undefined, needBy: f.needBy || undefined, needFor: f.needFor.trim() || undefined } })
  }
  return (
    <div className="add" role="group" onKeyDown={e => { if (e.key === 'Enter' && e.target instanceof HTMLInputElement) submit() }}>
      <label htmlFor="add-ref">{t('Application number', 'अर्ज क्रमांक')}</label>
      <input id="add-ref" value={f.ref} maxLength={40} autoComplete="off" aria-invalid={noRef} onChange={set('ref')} />
      {noRef && <p className="error" role="alert">{t('Enter the number on your receipt.', 'पावतीवरील क्रमांक लिहा.')}</p>}
      <label htmlFor="add-field">{t('What is the remark about?', 'शेरा कशाबद्दल आहे?')}</label>
      <select id="add-field" value={f.field} onChange={set('field')}>{(Object.keys(FIELDS) as Field[]).map(k => <option key={k} value={k}>{FIELDS[k][s.lang]}</option>)}</select>
      <label htmlFor="add-remark">{t('Officer’s remark, exactly as written', 'अधिकाऱ्याचा शेरा, जसा लिहिला आहे तसाच')}</label>
      <textarea id="add-remark" rows={3} maxLength={600} value={f.remark} aria-invalid={noRemark} onChange={set('remark')} />
      {noRemark && <p className="error" role="alert">{t('Copy the remark shown with your application.', 'तुमच्या अर्जावर दिलेला शेरा इथे लिहा.')}</p>}
      <details>
        <summary>{t('Add dates and the desk that returned it', 'तारखा आणि कोणी परत पाठवला ते जोडा')}</summary>
        <div className="date-form two-up">
          <label>{t('Returned by', 'कोणी परत पाठवला')}<select id="add-desk" value={f.desk} onChange={set('desk')}><option value="">{t('Not sure', 'माहीत नाही')}</option>{ALL_DESKS.map((d, i) => <option key={i} value={i}>{d[s.lang]}</option>)}</select></label>
          <label>{t('Applied on', 'अर्ज केल्याची तारीख')}<input type="date" id="add-applied" max={TODAY} value={f.applied} onChange={set('applied')} /></label>
          <label>{t('Returned on', 'परत आल्याची तारीख')}<input type="date" id="add-returned" max={TODAY} value={f.returned} onChange={set('returned')} /></label>
          <label>{t('Needed by', 'कधीपर्यंत हवे')}<input type="date" id="add-need" min={TODAY} value={f.needBy} onChange={set('needBy')} /></label>
          <label className="wide">{t('Needed for, such as a scholarship', 'कशासाठी हवे, उदा. शिष्यवृत्ती')}<input id="add-for" maxLength={60} value={f.needFor} onChange={set('needFor')} /></label>
        </div>
      </details>
      <Btn id="add-go" onClick={submit}>{t('Check the remark', 'शेरा तपासा')}</Btn>
      <p className="fine">{t('Stays in this browser tab and is cleared when you close it. Leave out Aadhaar, phone and bank numbers.', 'ही माहिती फक्त या ब्राउझर टॅबमध्ये राहते आणि टॅब बंद केल्यावर पुसली जाते. आधार, फोन किंवा बँक खाते क्रमांक लिहू नका.')}</p>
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
const Side = ({ c }: { c: Application }) => <aside className="side"><KeyDates c={c} /><Alerts c={c} /><Timeline id={c.id} /></aside>

export function MyApplication({ id }: { id: CaseId }) {
  const { s } = useStore(), t = useT()
  const c = s.cases[id], nav = useNav(id), o = outcomeFor(s, id)
  const quotes = o.kind === 'explain' && !o.bypassed && !c.reply?.direct ? o.quotes : []
  const compared = o.kind === 'explain' && o.bypassed && !c.reviewRef // shown side by side instead
  return (
    <div className="wrap page-body">
      <Head id={id} title={t(`Application ${c.ref}`, `अर्ज ${c.ref}`)} />
      <div className="columns">
        <div className="stack">
          {!compared && <Officer text={c.remark} quotes={c.reply ? [] : quotes} />}
          {c.stage === 'issued' ? <Issued /> : c.stage === 'resubmitted' ? <Receipt id={id} />
            : c.stage === 'replied' ? (
              <>
                <Officer text={c.reply!.text} kind="reply" at={c.reply!.at} quotes={quotes} />
                <Guidance id={id} nav={nav} />
              </>
            ) : c.stage === 'sent' ? (
              <Notice tone="navy" title={t(`Your question is with the ${deskName(c).en}`, `तुमचा प्रश्न पाठवला आहे: ${deskName(c).mr}`)}>
                <p>{t('The reply will appear here, on this application.', 'उत्तर इथेच, या अर्जावर दिसेल.')}</p>
                <Btn kind="link" onClick={nav.ask}>{t('See the question', 'प्रश्न पाहा')}</Btn>
              </Notice>
            ) : <Guidance id={id} nav={nav} />}
        </div>
        <Side c={c} />
      </div>
    </div>
  )
}

export function Ask({ id }: { id: CaseId }) {
  const { s } = useStore(), t = useT(), c = s.cases[id]
  return (
    <div className="wrap page-body">
      <Head id={id} title={t('Ask the officer', 'अधिकाऱ्याला विचारा')} />
      <div className="columns">
        <div className="stack"><Officer text={c.remark} /><Question key={id} id={id} nav={useNav(id)} /></div>
        <Side c={c} />
      </div>
    </div>
  )
}

export function Correct({ id }: { id: CaseId }) {
  const { s, do: go } = useStore(), t = useT(), c = s.cases[id]
  return (
    <div className="wrap page-body">
      <Head id={id} title={t('Correct the application', 'अर्ज दुरुस्त करा')} />
      <div className="columns">
        <Correction key={id} id={id} nav={useNav(id)} back={() => go({ t: 'go', route: 'application' })} />
        <Side c={c} />
      </div>
    </div>
  )
}
