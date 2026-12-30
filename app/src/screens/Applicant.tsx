import { Icon } from '../portal/Icon'
import { SudhaarLogo, SudhaarMark } from '../logo'
import { SMS_TEXT, outcomeFor, useStore, useT } from '../store'
import type { Application, CaseId, L } from '../engine/types'
import { deskName, directOf, isExample } from '../engine/cases'
import { TODAY } from '../engine/rules'
import { Sky } from '../art'
import { Check } from './Check'
import { Btn, SudhaarPanel, KeyDates, Notice, Officer, Origin, Tag, Timeline, Tracker, fmt, nextStep, useRead } from '../ui'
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

/** The top of every application page, as the portal shows it: which application, its status and where it is. */
const Head = ({ title, more, id }: { title?: string; more?: string; id: CaseId }) => {
  const { s, do: go } = useStore(), t = useT(), c = s.cases[id], main = s.route === 'application'
  return (
    <div className="band">
      <div className="wrap">
        <button type="button" className="back" onClick={() => go({ t: 'go', route: main ? 'home' : 'application' })}>{main ? t('My applications', 'माझे अर्ज') : t(`Back to application ${c.ref}`, `अर्ज ${c.ref} कडे परत`)}</button>
        <h1>{title ?? t('Income certificate', 'उत्पन्न प्रमाणपत्र')}</h1>
        <p className="which-app">{t(`Application ${c.ref}`, `अर्ज ${c.ref}`)} <Status c={c} /></p>
        {more && <p className="lead">{more}</p>}
        {main && <Tracker c={c} />}
      </div>
    </div>
  )
}

/** The portal's own list. Sudhaar shows itself only on an application that was sent back. */
export function Home() {
  const { s, do: go } = useStore(), t = useT(), show = useRead()
  const mine = Object.values(s.cases).filter(c => c.via === 'online' || isExample(c.id)).reverse()
  const back = mine.filter(c => c.stage === 'returned' || c.stage === 'replied').length
  return (
    <div className="home">
      <div className="hero">
        <Sky />
        <div className="wrap">
          <h1>{t('My applications', 'माझे अर्ज')}</h1>
          <p>{back > 1 ? t(`${back} applications need you.`, `${back} अर्जांवर तुम्हाला काही करायचे आहे.`) : back ? t('One application needs you.', 'एका अर्जावर तुम्हाला काही करायचे आहे.') : t('Nothing needs you right now.', 'सध्या तुम्हाला काहीही करायचे नाही.')}</p>
        </div>
      </div>
      <div className="wrap lift">
        <div className="sheet-card">
          {mine.length > 0 ? <ul className="list" id="mine">
            {mine.map(c => (
              <li key={c.id}>
                <button type="button" data-case={c.id} onClick={() => go({ t: 'scenario', id: c.id })}>
                  <span className="which"><b>{t('Income certificate', 'उत्पन्न प्रमाणपत्र')}</b><small>{c.ref}</small></span>
                  <span className="what"><Status c={c} /><q>{(o => show(o.text, o.reading).text)(c.reply?.text ?? c.remark)}</q></span>
                  <span className="todo">{c.stage !== 'resubmitted' && c.stage !== 'issued' && <SudhaarMark />}<b>{nextStep(c, outcomeFor(s, c.id), t).title}</b></span>
                </button>
              </li>
            ))}
          </ul> : <p className="none">{t('No applications here yet.', 'इथे अजून एकही अर्ज नाही.')}</p>}
          <div className="under-list">
            {s.cases.seeded?.stage === 'returned' && <p className="fine">{t('These are examples. IC-105 has wrong advice on purpose, to show how to report it.', 'हे नमुना अर्ज आहेत. चूक कशी कळवायची हे दाखवण्यासाठी IC-105 मध्ये मुद्दाम चुकीची सूचना आहे.')}</p>}
            <Btn icon="plus" kind="plain" id="to-add" onClick={() => go({ t: 'go', route: 'add' })}>{t('Add an application', 'अर्ज जोडा')}</Btn>
          </div>
        </div>
      </div>
      <div className="wrap page-body">
        <section className="block columns3">
          <div><h2>{t('What is Sudhaar?', 'सुधार म्हणजे काय?')}</h2><p>{t('Help for an application that was sent back. Its AI reads only the officer’s remark, never your documents or income.', 'परत आलेल्या अर्जासाठी मदत. त्यातील AI फक्त अधिकाऱ्याचा शेरा वाचते, तुमची कागदपत्रे किंवा उत्पन्न कधीही नाही.')}</p><button type="button" className="text-link" data-nav="how" onClick={() => go({ t: 'go', route: 'how' })}>{t('How it decides', 'निर्णय कसा होतो')}</button></div>
          <div><h2>{t('Can’t do this alone?', 'एकट्याने जमत नाही?')}</h2><p>{t('A Seva Kendra operator can read the remark aloud and, with your permission, send your question.', 'सेवा केंद्रातील ऑपरेटर शेरा वाचून दाखवू शकतात आणि तुमच्या परवानगीने प्रश्न पाठवू शकतात.')}</p><button type="button" className="text-link" onClick={() => go({ t: 'go', route: 'assisted' })}>{t('Seva Kendra', 'सेवा केंद्र')}</button></div>
          <div><h2>{t('Taking too long?', 'खूप वेळ लागतोय?')}</h2><p>{t('The notified time is 15 days from a complete application. If it passes without a decision, you can appeal.', 'पूर्ण अर्ज मिळाल्यापासून 15 दिवसांची मुदत आहे. तोपर्यंत निर्णय न झाल्यास तुम्ही अपील करू शकता.')}</p><button type="button" className="text-link" onClick={() => go({ t: 'go', route: 'help' })}>{t('Help and your rights', 'मदत आणि तुमचे हक्क')}</button></div>
        </section>
      </div>
    </div>
  )
}

/** For an application made at a Seva Kendra or on another account, which the portal does not list here. */
export function Add() {
  const { do: go } = useStore(), t = useT()
  return (
    <>
      <div className="band"><div className="wrap">
        <button type="button" className="back" onClick={() => go({ t: 'go', route: 'home' })}>{t('My applications', 'माझे अर्ज')}</button>
        <h1>{t('Add an application', 'अर्ज जोडा')}</h1>
        <p className="lead">{t('For an income certificate that was sent back but is not in your list.', 'परत आलेला पण तुमच्या यादीत नसलेला उत्पन्न प्रमाणपत्राचा अर्ज.')}</p>
      </div></div>
      <div className="wrap page-body"><Check /></div>
    </>
  )
}

function Alerts({ c }: { c: Application }) {
  const { s, do: go } = useStore(), t = useT()
  if (c.stage === 'issued') return null
  return (
    <section className="alerts">
      <label className="tick"><input type="checkbox" id="sms" checked={!!c.sms} onChange={e => go({ t: 'sms', id: c.id, on: e.target.checked })} /><Icon name="sms" /><span>{t('SMS me when the office replies', 'कार्यालयाचे उत्तर आल्यावर मला SMS पाठवा')}</span></label>
      {c.sms && <p className="fine">“{SMS_TEXT[s.lang]}” {t('Nothing else is in the message, in case others use your phone.', 'फोन इतरांच्या हातात असू शकतो, म्हणून संदेशात यापेक्षा जास्त काही नसते.')}</p>}
    </section>
  )
}
export const Side = ({ c }: { c: Application }) => {
  const { do: go } = useStore(), t = useT()
  return (
    <aside className="side">
      <KeyDates c={c} /><Alerts c={c} />
      <section><h2>{t('Going to an office or a Seva Kendra?', 'कार्यालयात किंवा सेवा केंद्रात जात आहात?')}</h2><button type="button" className="text-link with-icon" id="to-slip" onClick={() => go({ t: 'go', route: 'slip' })}><Icon name="print" /><span>{t('Take a one-page slip with you', 'एका पानाची चिठ्ठी सोबत न्या')}</span></button></section>
      <Timeline id={c.id} />
    </aside>
  )
}

export function MyApplication({ id }: { id: CaseId }) {
  const { s } = useStore(), t = useT(), show = useRead()
  const c = s.cases[id], nav = useNav(id), o = outcomeFor(s, id), step = nextStep(c, o, t)
  const quotes = o.kind === 'explain' && !o.bypassed && !c.reply?.direct ? o.quotes : []
  const done = c.stage === 'resubmitted' || c.stage === 'issued'
  const compared = o.kind === 'explain' && o.bypassed && !c.reviewRef // shown side by side instead
  return (
    <>
      <Head id={id} />
      <div className="wrap page-body columns">
        <div className="stack">
          {!compared && <Officer text={c.remark} quotes={c.reply ? [] : quotes} />}
          {c.stage === 'replied' && <Officer text={c.reply!.text} kind="reply" at={c.reply!.at} quotes={quotes} />}
          {done ? <div className="stack"><div><h2 className="step-title">{step.title}</h2>{step.more && <p className="lead">{step.more}</p>}</div>{c.stage === 'issued' ? <Issued /> : <Receipt id={id} />}</div> : (
            <SudhaarPanel title={step.title} more={c.stage === 'returned' && o.kind === 'ask' ? undefined : step.more}>
              {c.stage === 'sent' ? (
                <Notice tone="navy" title={t(`Your question is with the ${deskName(c).en}`, `तुमचा प्रश्न पाठवला आहे: ${deskName(c).mr}`)}>
                  <p>“{show(c.sent!.text).text}”</p>
                  <p className="fine">{t('The reply will appear here, on this application.', 'उत्तर इथेच, या अर्जावर दिसेल.')}</p>
                  <Btn kind="link" onClick={nav.ask}>{t('See the question', 'प्रश्न पाहा')}</Btn>
                </Notice>
              ) : <Guidance id={id} nav={nav} />}
            </SudhaarPanel>
          )}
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
        <div className="stack"><Officer text={c.remark} /><SudhaarPanel><Question key={id} id={id} nav={useNav(id)} /></SudhaarPanel></div>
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
  const { s } = useStore(), t = useT(), c = s.cases[id], o = outcomeFor(s, id), step = nextStep(c, o, t), direct = directOf(c), show = useRead()
  const said = (text: string, byHand?: L) => { const x = show(text, byHand); return <><span lang={x.lang}>“{x.text}”</span><Origin shown={x} text={text} /></> }
  const reported = !!c.reviewRef && !c.reply
  const instruction = reported ? '' : direct ? step.title : o.kind === 'rule' || (o.kind === 'explain' && !o.bypassed) ? o.rule.instruction[s.lang] : ''
  return (
    <div className="slip-page">
      <div className="actions no-print"><Btn icon="print" id="print" onClick={() => window.print()}>{t('Print this slip', 'ही चिठ्ठी प्रिंट करा')}</Btn>{back && <Btn kind="plain" onClick={back}>{t('Back', 'मागे')}</Btn>}</div>
      <article className="slip">
        <header><h1>{t('Correction slip', 'दुरुस्ती चिठ्ठी')}</h1><p>{t('Income certificate', 'उत्पन्न प्रमाणपत्र')}<br />{fmt(TODAY)}</p></header>
        <dl>
          <div><dt>{t('Application number', 'अर्ज क्रमांक')}</dt><dd className="number">{c.ref}</dd></div>
          <div><dt>{t('Remark about', 'शेरा याबद्दल')}</dt><dd>{c.proofType[s.lang]}</dd></div>
        </dl>
        <section><h2>{t('The officer wrote', 'अधिकाऱ्याने लिहिले')}</h2><div className="words">{said(c.remark.text, c.remark.reading)}</div></section>
        {c.sent && <section><h2>{t('The applicant asked', 'अर्जदाराने विचारले')}</h2><div>{said(c.sent.text)}</div><p><small>{c.sent.at}</small></p></section>}
        {c.reply && <section><h2>{t('The officer replied', 'अधिकाऱ्याने उत्तर दिले')}</h2><div className="words">{said(c.reply.text.text, c.reply.text.reading)}</div><p><small>{c.reply.at}</small></p></section>}
        {instruction && <section className="do"><h2>{t('To do', 'काय करायचे')}</h2><p>{instruction}</p></section>}
        {!instruction && c.stage === 'returned' && <section className="do"><h2>{t('To ask at the office', 'कार्यालयात विचारा')}</h2><p>{o.kind === 'ask' ? (c.draft[s.lang] ?? draftFor(s, id)?.[s.lang]) : t('What exactly should be corrected?', 'नेमके काय दुरुस्त करायचे आहे?')}</p></section>}
        {(c.receipt || c.reviewRef) && <p>{[c.receipt, c.reviewRef].filter(Boolean).join(', ')}</p>}
        <section className="write"><h2>{t('For the office to write', 'कार्यालयाने लिहिण्यासाठी')}</h2><i /><i /><i /></section>
        <div className="made"><SudhaarLogo /><p className="fine">{t('Made with Sudhaar, a proposal for Aaple Sarkar. This is not a government receipt or an approval.', 'आपले सरकारसाठी प्रस्तावित ‘सुधार’ द्वारे तयार केलेली. ही शासकीय पावती किंवा मंजुरी नाही.')}</p></div>
      </article>
    </div>
  )
}
