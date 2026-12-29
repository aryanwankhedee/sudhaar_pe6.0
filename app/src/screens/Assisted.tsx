import { Icon } from '../portal/Icon'
import { SudhaarLogo } from '../logo'
import { useEffect, useState } from 'react'
import { SMS_TEXT, outcomeFor, useStore, useT, type AssistStep } from '../store'
import type { CaseId } from '../engine/types'
import { isExample } from '../engine/cases'
import { Slip } from './Applicant'
import { AddForm } from './Check'
import { Btn, LangSwitch, Notice, Officer } from '../ui'
import { Correction, Guidance, Question, Receipt, type Nav } from '../flows'

const ORDER: AssistStep[][] = [['start', 'permission'], ['new', 'read'], ['alert', 'away'], ['permission2', 'reply', 'entry'], ['correct', 'receipt']]

export function Assisted() {
  const { s, do: go, top } = useStore(), t = useT()
  const { step, caseId: id } = s.session
  const sms = id ? s.cases[id].sms : undefined
  const to = (next: AssistStep) => () => { go({ t: 'session', patch: { step: next } }); top() }
  const steps = [t('Permission', 'परवानगी'), t('Read the remark', 'शेरा वाचा'), t('Notify', 'संदेश'), t('Read the reply', 'उत्तर वाचा'), t('Applicant confirms', 'अर्जदाराची खात्री')]
  const at = ORDER.findIndex(g => g.includes(step))
  const nav: Nav = {
    ask: () => { if (id) go({ t: 'usual', id, on: false }); to('read')(); setAsking(true) },
    correct: () => { if (id) go({ t: 'usual', id, on: false }); to('entry')() },
    usual: () => { if (id) go({ t: 'usual', id, on: true }); to('entry')() },
  }
  const [asking, setAsking] = useState(false)
  useEffect(() => setAsking(false), [id])

  return (
    <div className="assisted">
      <div className="wrap page-body">
        <div className="head">
          <h1>{t('Seva Kendra', 'सेवा केंद्र')}</h1>
          <p>{step === 'start' ? t('Help an applicant on a shared computer. They decide, you read and type.', 'सर्वांच्या वापराच्या संगणकावर अर्जदाराला मदत करा. निर्णय त्यांचा, वाचणे आणि लिहिणे तुमचे.') : <>{t(`Step ${at + 1} of ${steps.length}`, `${steps.length} पैकी ${at + 1} वी पायरी`)}: <b>{steps[at]}</b></>}</p>
        </div>

        {id && <SessionBar id={id} />}

        <div className="stage" key={step}>
          {step === 'start' && <Start />}

          {(step === 'permission' || step === 'permission2') && (
            <Permission again={step === 'permission2'} yes={() => { go({ t: 'clock', now: Date.now(), down: false }); to(!id ? 'new' : s.cases[id].stage === 'resubmitted' || s.cases[id].stage === 'issued' ? 'correct' : s.cases[id].stage === 'replied' ? 'reply' : 'read')() }} no={() => go({ t: 'clearSession' })} />
          )}

          {step === 'new' && (
            <div className="stack">
              <h2>{t('Copy the remark from the application', 'अर्जावरील शेरा जसाच्या तसा लिहा')}</h2>
              <p>{t('Ask the applicant for the receipt, or open the application on Aaple Sarkar with them.', 'अर्जदाराकडून पावती घ्या किंवा त्यांच्यासोबत आपले सरकार पोर्टलवर अर्ज उघडा.')}</p>
              <AddForm via="kendra" />
              <Btn kind="link" onClick={() => go({ t: 'clearSession' })}>{t('Cancel and clear', 'रद्द करा आणि माहिती पुसा')}</Btn>
            </div>
          )}

          {step === 'read' && id && (
            <div className="stack">
              <SudhaarLogo />
              <h2>{t('Read this aloud to the applicant', 'हे अर्जदाराला मोठ्याने वाचून दाखवा')}</h2>
              <Officer text={s.cases[id].remark} big />
              {!asking && <Guidance id={id} nav={nav} assisted />}
              {(asking || (outcomeFor(s, id).kind === 'ask' && s.cases[id].stage === 'returned') || s.cases[id].stage === 'sent') && (
                <>
                  <p className="choice">{t('The applicant can change the language, edit the question, send it or continue without AI.', 'अर्जदार भाषा बदलू शकतात, प्रश्न बदलू शकतात, पाठवू शकतात किंवा AI शिवाय पुढे जाऊ शकतात.')}</p>
                  <Question id={id} nav={nav} assisted />
                </>
              )}
              {s.cases[id].stage === 'sent' && <div className="actions"><Btn icon="sms" id="to-alert" onClick={to('alert')}>{t('Next: offer an alert', 'पुढे: संदेशाबद्दल विचारा')}</Btn></div>}
            </div>
          )}

          {step === 'alert' && id && (
            <div className="with-phone">
              <div className="stack">
                <h2>{t('Would the applicant like an SMS when a reply is ready?', 'उत्तर आल्यावर अर्जदाराला SMS हवा आहे का?')}</h2>
                <p>{t('This is optional. It saves a trip made only to check for an update. The message has no name, income, document or remark in it, because a phone may be shared at home.', 'हे बंधनकारक नाही. यामुळे फक्त चौकशीसाठी मारावी लागणारी फेरी वाचते. घरातील इतर लोकही फोन वापरत असतील, म्हणून संदेशात नाव, उत्पन्न, कागदपत्र किंवा शेरा नसतो.')}</p>
                <div className="choices" role="group">
                  <button type="button" id="sms-yes" aria-pressed={sms === true} onClick={() => go({ t: 'sms', id, on: true })}><Icon name="sms" />{t('Yes, send an SMS', 'हो, SMS पाठवा')}</button>
                  <button type="button" id="sms-no" aria-pressed={sms === false} onClick={() => go({ t: 'sms', id, on: false })}><Icon name="no-sms" />{t('No SMS', 'SMS नको')}</button>
                </div>
                <p className="fine">{t('The message goes to the number already held by the portal.', 'पोर्टलकडे आधीपासून असलेल्या क्रमांकावरच संदेश जातो.')}</p>
                {sms !== undefined && <ExitBox id={id} />}
              </div>
              <Phone text={sms === false ? null : SMS_TEXT[s.lang]} preview />
            </div>
          )}

          {step === 'away' && <Away />}

          {step === 'reply' && id && (
            <div className="stack">
              <SudhaarLogo />
              <h2>{t('Read the reply aloud', 'उत्तर मोठ्याने वाचून दाखवा')}</h2>
              <Question id={id} nav={nav} assisted />
              {s.cases[id].stage === 'sent' && <div className="actions"><Btn icon="sms" id="to-alert" onClick={to('alert')}>{t('Next: offer an alert', 'पुढे: संदेशाबद्दल विचारा')}</Btn></div>}
            </div>
          )}

          {step === 'entry' && id && <Entry id={id} next={to('correct')} back={to(s.cases[id].stage === 'replied' ? 'reply' : 'read')} />}

          {step === 'correct' && id && (
            s.cases[id].stage === 'resubmitted' || s.cases[id].stage === 'issued'
              ? <div className="stack"><Receipt id={id} /><ExitBox id={id} /></div>
              : <div className="stack"><Notice tone="amber" title={t('Turn the screen to the applicant', 'स्क्रीन अर्जदाराकडे वळवा')}><p>{t('The applicant chooses and confirms. The operator does not confirm for them.', 'अर्जदार स्वतः निवडतात आणि खात्री करतात. ऑपरेटर त्यांच्या वतीने खात्री करत नाहीत.')}</p></Notice><Correction id={id} nav={nav} back={to(s.cases[id].stage === 'replied' ? 'reply' : 'read')} assisted /></div>
          )}
        </div>
      </div>
    </div>
  )
}

function Permission({ again, yes, no }: { again: boolean; yes: () => void; no: () => void }) {
  const { s, do: go } = useStore(), t = useT()
  return (
    <div className="stack permission">
      <p>{again ? t('This is a new session, so ask again.', 'अर्ज पुन्हा नव्याने उघडत आहोत, म्हणून परत परवानगी विचारा.') : t('Read this question aloud.', 'हा प्रश्न मोठ्याने वाचा.')}</p>
      <h2>{t('May the operator open your application and read it aloud to you?', 'ऑपरेटरने तुमचा अर्ज उघडून तुम्हाला वाचून दाखवावा का?')}</h2>
      <LangSwitch value={s.lang} onChange={lang => go({ t: 'lang', lang })} label={t('Language the applicant prefers', 'अर्जदाराची भाषा')} />
      <ul className="plain">
        <li>{t('Permission is for this application and this session only.', 'ही परवानगी फक्त या अर्जासाठी आणि या वेळेपुरती आहे.')}</li>
        <li>{t('Your voice is not recorded.', 'तुमचा आवाज रेकॉर्ड केला जात नाही.')}</li>
        <li>{t('The screen is cleared when you finish.', 'काम संपल्यावर स्क्रीनवरील माहिती पुसली जाते.')}</li>
      </ul>
      <div className="choices" role="group">
        <button type="button" id="consent-yes" onClick={yes}>{t('Applicant says yes', 'अर्जदाराची परवानगी आहे')}</button>
        <button type="button" onClick={no}>{t('Applicant says no', 'अर्जदाराची परवानगी नाही')}</button>
      </div>
    </div>
  )
}

/** Outage time and correction time are two figures and are never added together. */
function SessionBar({ id }: { id: CaseId }) {
  const { s, do: go } = useStore(), t = useT()
  const [now, setNow] = useState(Date.now())
  const k = s.session.clock
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i) }, [])
  if (!k) return null
  const live = Math.max(0, now - k.since)
  const show = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`
  return (
    <div className={`session-bar ${k.down ? 'down' : ''}`}>
      <span><small>{t('Open case', 'उघडलेला अर्ज')}</small>{s.cases[id].ref}</span>
      <span><small>{t('Correction time', 'दुरुस्तीचा वेळ')}</small>{show(k.work + (k.down ? 0 : live))}</span>
      <span><small>{t('Outage time', 'पोर्टल बंद वेळ')}</small>{show(k.outage + (k.down ? live : 0))}</span>
      <button type="button" aria-pressed={k.down} onClick={() => go({ t: 'clock', now: Date.now(), down: !k.down })}>{k.down ? t('Portal is back', 'पोर्टल सुरू झाले') : t('Portal is down', 'पोर्टल बंद आहे')}</button>
      <QuickExit id={id} />
    </div>
  )
}

function QuickExit({ id }: { id: CaseId }) {
  const { s } = useStore(), t = useT()
  const [open, setOpen] = useState(false)
  if (s.session.step === 'alert' || (s.session.step === 'correct' && ['resubmitted', 'issued'].includes(s.cases[id].stage))) return null
  return <><button type="button" id="quick-exit" aria-expanded={open} onClick={() => setOpen(!open)}>{t('Exit and clear', 'बाहेर पडा आणि माहिती पुसा')}</button>{open && <ExitBox id={id} />}</>
}

function ExitBox({ id }: { id: CaseId }) {
  const { s, do: go, top } = useStore(), t = useT()
  const c = s.cases[id], ref = c.receipt ?? c.reviewRef
  const refs = [c.reviewRef, c.receipt].filter(Boolean), key = refs.join(' '), handed = s.session.handedOver === key
  const [slip, setSlip] = useState(false)
  return (
    <section className="exit" id="exit-box">
      {ref && (
        <>
          <p>{t('Read this back to the applicant and hand it over in writing.', 'हे अर्जदाराला वाचून दाखवा आणि लिहून द्या.')}</p>
          {refs.map(r => <strong key={r}>{r}</strong>)}
          <label className="tick"><input type="checkbox" id="handed" checked={handed} onChange={e => go({ t: 'session', patch: { handedOver: e.target.checked ? key : '' } })} />{t('Read back and handed over', 'वाचून दाखवले आणि लिहून दिले')}</label>
        </>
      )}
      <Btn icon="print" kind="link" id="kendra-slip" onClick={() => setSlip(!slip)}>{slip ? t('Hide the slip', 'चिठ्ठी लपवा') : t('Print a slip to hand over', 'देण्यासाठी चिठ्ठी प्रिंट करा')}</Btn>
      {slip && <Slip id={id} />}
      <Btn id="clear-session" disabled={!!ref && !handed} onClick={() => { go({ t: 'clearSession' }); top() }}>{t('End session and clear this screen', 'काम संपवा आणि स्क्रीनवरील माहिती पुसा')}</Btn>
      <p className="fine">{t('Clears permission and everything on this computer. The question and any reply stay with the application.', 'परवानगी संपते आणि या संगणकावरील सर्व माहिती पुसली जाते. प्रश्न आणि आलेले उत्तर अर्जासोबत राहतात.')}</p>
    </section>
  )
}

function Phone({ text, preview }: { text: string | null; preview?: boolean }) {
  const t = useT()
  return (
    <figure className="phone">
      <figcaption>{preview ? t('What the applicant’s phone would show', 'अर्जदाराच्या फोनवर असे दिसेल') : t('The applicant’s phone, at home', 'घरी अर्जदाराचा फोन')}</figcaption>
      <p className={text ? 'bubble' : 'fine'}>{text ?? t('No message', 'संदेश नाही')}</p>
    </figure>
  )
}

/** Returning applicants are found by number, so a shared screen never lists who came before. */
function Start() {
  const { s, do: go } = useStore(), t = useT()
  const [ref, setRef] = useState(''), [missing, setMissing] = useState(false)
  const find = (v: string) => {
    const c = Object.values(s.cases).find(x => x.ref.toLowerCase() === v.trim().toLowerCase())
    if (c) go({ t: 'openCase', id: c.id }); else setMissing(true)
  }
  const examples = Object.values(s.cases).filter(c => isExample(c.id))
  return (
    <div className="two-doors">
      <section>
        <h2>{t('New applicant', 'नवीन अर्जदार')}</h2>
        <p>{t('Ask for permission first, then copy the officer’s remark.', 'आधी परवानगी विचारा, नंतर अधिकाऱ्याचा शेरा लिहा.')}</p>
        <Btn icon="person" id="kendra-new" onClick={() => go({ t: 'newSession' })}>{t('Start', 'सुरू करा')}</Btn>
      </section>
      <section>
        <h2>{t('Applicant coming back', 'परत आलेले अर्जदार')}</h2>
        <div className="find" role="group" onKeyDown={e => { if (e.key === 'Enter' && e.target instanceof HTMLInputElement) find(ref) }}>
          <label htmlFor="kendra-ref">{t('Application number', 'अर्ज क्रमांक')}</label>
          <div><input id="kendra-ref" value={ref} autoComplete="off" onChange={e => { setRef(e.target.value); setMissing(false) }} /><Btn kind="plain" id="kendra-find" onClick={() => find(ref)}>{t('Open', 'उघडा')}</Btn></div>
          {missing && <p className="error" role="alert">{t('No application with this number has been started here.', 'या क्रमांकाचा अर्ज इथे सुरू केलेला नाही.')}</p>}
        </div>
        {examples.length > 0 && <p className="fine">{t('Examples:', 'नमुने:')} {examples.map(c => <button type="button" className="text-link" key={c.id} data-open={c.id} onClick={() => find(c.ref)}>{c.ref}</button>)}</p>}
      </section>
    </div>
  )
}

function Away() {
  const { s, do: go } = useStore(), t = useT()
  const replied = Object.values(s.cases).some(c => c.stage === 'replied' && c.sms)
  return (
    <div className="with-phone">
      <div className="stack">
        <Notice tone="green" title={t('Session cleared', 'माहिती पुसली आहे')}><p>{t('Nothing from the last applicant is on this screen. Opening the application again needs new permission.', 'आधीच्या अर्जदाराची कोणतीही माहिती या स्क्रीनवर नाही. अर्ज पुन्हा उघडण्यासाठी नवीन परवानगी लागेल.')}</p></Notice>
        <p>{t('The applicant can go home. When the tehsil office replies, those who chose an SMS get one short message.', 'अर्जदार घरी जाऊ शकतात. तहसील कार्यालयाचे उत्तर आल्यावर SMS निवडलेल्यांना एक छोटा संदेश मिळतो.')}</p>
        <div className="actions"><Btn id="next-applicant" onClick={() => go({ t: 'session', patch: { step: 'start' } })}>{t('Next applicant', 'पुढील अर्जदार')}</Btn></div>
      </div>
      <Phone text={replied ? SMS_TEXT[s.lang] : null} />
    </div>
  )
}

function Entry({ id, next, back }: { id: CaseId; next: () => void; back: () => void }) {
  const { s } = useStore(), t = useT()
  const [shown, setShown] = useState(false), [wrong, setWrong] = useState(false)
  const c = s.cases[id]
  return (
    <div className="stack">
      <h2>{t('Read the entry aloud. Is it what the applicant said?', 'नोंद मोठ्याने वाचा. अर्जदाराने सांगितले तेच आहे का?')}</h2>
      <dl className="facts large">
        <div><dt>{t('Service', 'सेवा')}</dt><dd>{t('Income certificate', 'उत्पन्न प्रमाणपत्र')}</dd></div>
        <div><dt>{t('Attached under', 'या भागात जोडलेले')}</dt><dd>{c.proofType[s.lang]}</dd></div>
        <div><dt>{t('Application number', 'अर्ज क्रमांक')}</dt><dd>{c.ref}</dd></div>
        {isExample(id) && <div><dt>{t('Income entered', 'नोंदवलेले उत्पन्न')}</dt><dd>{shown ? t('₹96,000 a year (ninety-six thousand rupees)', 'वार्षिक ₹96,000 (शहाण्णव हजार रुपये)') : <><span aria-hidden="true">₹ ••••••</span> <Btn kind="link" onClick={() => setShown(true)}>{t('Show to the applicant', 'अर्जदाराला दाखवा')}</Btn></>}</dd></div>}
      </dl>
      <p className="fine">{isExample(id) ? t('This text view works without downloading the scan. The amount stays hidden until the applicant asks.', 'स्कॅन डाउनलोड न करता ही माहिती वाचता येते. अर्जदाराने सांगेपर्यंत रक्कम लपवलेली असते.') : t('Read the income, name and address from the open application. Do not type them here.', 'उत्पन्न, नाव आणि पत्ता उघडलेल्या अर्जातून वाचून दाखवा. ते इथे लिहू नका.')}</p>
      {wrong
        ? <Notice tone="rose" title={t('Do not resubmit yet', 'अजून पुन्हा सादर करू नका')}><p>{t('Correct the entry through the usual Aaple Sarkar process first. Nothing has been sent.', 'आधी आपले सरकार पोर्टलवरील नेहमीच्या प्रक्रियेने नोंद दुरुस्त करा. काहीही पाठवलेले नाही.')}</p><Btn kind="link" onClick={() => setWrong(false)}>{t('Check the entry again', 'नोंद पुन्हा तपासा')}</Btn></Notice>
        : <div className="choices" role="group"><button type="button" id="entry-ok" onClick={next}>{t('Yes, it is correct', 'हो, बरोबर आहे')}</button><button type="button" onClick={() => setWrong(true)}>{t('No, something is wrong', 'नाही, चूक आहे')}</button></div>}
      <Btn kind="link" onClick={back}>{t('Back to the officer’s words', 'अधिकाऱ्याच्या शब्दांकडे परत')}</Btn>
    </div>
  )
}
