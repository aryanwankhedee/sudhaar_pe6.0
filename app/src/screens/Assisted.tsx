import { useEffect, useState } from 'react'
import { outcomeFor, useStore, useT, type AssistStep } from '../store'
import type { CaseId } from '../engine/types'
import { Btn, Preview, LangSwitch, Notice, Officer } from '../ui'
import { Correction, Guidance, Question, Receipt, type Nav } from '../flows'

const SMS = { en: 'A reply to your application is ready. Sign in to view it.', mr: 'तुमच्या अर्जाबाबत उत्तर आले आहे. पाहण्यासाठी साइन इन करा.' }
const ORDER: AssistStep[][] = [['start', 'permission'], ['read'], ['alert', 'away'], ['permission2', 'reply', 'entry'], ['correct', 'receipt']]

export function Assisted() {
  const { s, do: go } = useStore(), t = useT()
  const { step, caseId: id } = s.session
  const sms = id ? s.cases[id].sms : undefined
  const to = (next: AssistStep) => () => { go({ t: 'session', patch: { step: next } }); window.scrollTo(0, 0) }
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
          <p>{t('For Seva Kendra operators on a shared computer.', 'सेवा केंद्रातील सर्वांच्या वापराच्या संगणकावर काम करणाऱ्या ऑपरेटरसाठी.')}</p>
          <h1>{t('Assisted access', 'सेवा केंद्रातून मदत')}</h1>
        </div>
        <ol className="steps">{steps.map((x, i) => <li key={x} aria-current={i === at ? 'step' : undefined} className={i < at ? 'done' : ''}><b>{i + 1}</b><span>{x}</span></li>)}</ol>

        {id && <SessionBar id={id} />}

        <div className="stage" key={step}>
          {step === 'start' && (
            <div className="stack">
              <h2>{t('No case is open on this computer', 'या संगणकावर कोणताही अर्ज उघडलेला नाही')}</h2>
              <p>{t('Ask the applicant before you open anything.', 'काहीही उघडण्यापूर्वी अर्जदाराला विचारा.')}</p>
              <div className="actions">
                <Btn id="open-assist" icon="file" onClick={() => go({ t: 'openCase', id: 'assist' })}>{t('Open application IC-206', 'अर्ज IC-206 उघडा')}</Btn>
                <Btn kind="plain" id="open-seeded" icon="file" onClick={() => go({ t: 'openCase', id: 'assistSeeded' })}>{t('Open application IC-207', 'अर्ज IC-207 उघडा')}</Btn>
              </div>
              <Preview more><p>{t('IC-207 receives a wrong suggestion.', 'IC-207 ला चुकीची सूचना मिळते.')}</p><Btn kind="plain" onClick={() => go({ t: 'skipToReply' })}>{t('Skip ahead: IC-206 has a reply', 'थेट पुढे: IC-206 चे उत्तर आले आहे')}</Btn></Preview>
            </div>
          )}

          {(step === 'permission' || step === 'permission2') && id && (
            <Permission again={step === 'permission2'} yes={() => { go({ t: 'clock', now: Date.now(), down: false }); to(s.cases[id].stage === 'resubmitted' ? 'correct' : s.cases[id].stage === 'replied' ? 'reply' : 'read')() }} no={() => go({ t: 'clearSession' })} />
          )}

          {step === 'read' && id && (
            <div className="stack">
              <h2>{t('Read this aloud to the applicant', 'हे अर्जदाराला मोठ्याने वाचून दाखवा')}</h2>
              <Officer text={s.cases[id].remark} big />
              {!asking && <Guidance id={id} nav={nav} assisted />}
              {(asking || (outcomeFor(s, id).kind === 'ask' && s.cases[id].stage === 'returned') || s.cases[id].stage === 'sent') && (
                <>
                  <p className="choice">{t('The applicant can change the language, edit the question, send it or continue without AI.', 'अर्जदार भाषा बदलू शकतात, प्रश्न बदलू शकतात, पाठवू शकतात किंवा AI शिवाय पुढे जाऊ शकतात.')}</p>
                  <Question id={id} nav={nav} assisted />
                </>
              )}
              {s.cases[id].stage === 'sent' && <div className="actions"><Btn id="to-alert" onClick={to('alert')}>{t('Next: offer an alert', 'पुढे: संदेशाबद्दल विचारा')}</Btn></div>}
            </div>
          )}

          {step === 'alert' && id && (
            <div className="with-phone">
              <div className="stack">
                <h2>{t('Would the applicant like an SMS when a reply is ready?', 'उत्तर आल्यावर अर्जदाराला SMS हवा आहे का?')}</h2>
                <p>{t('This is optional. It saves a trip made only to check for an update. The message has no name, income, document or remark in it, because a phone may be shared at home.', 'हे बंधनकारक नाही. यामुळे फक्त चौकशीसाठी मारावी लागणारी फेरी वाचते. घरातील इतर लोकही फोन वापरत असतील, म्हणून संदेशात नाव, उत्पन्न, कागदपत्र किंवा शेरा नसतो.')}</p>
                <div className="choices" role="group">
                  <button type="button" id="sms-yes" aria-pressed={sms === true} onClick={() => go({ t: 'sms', id, on: true })}>{t('Yes, send an SMS', 'हो, SMS पाठवा')}</button>
                  <button type="button" id="sms-no" aria-pressed={sms === false} onClick={() => go({ t: 'sms', id, on: false })}>{t('No SMS', 'SMS नको')}</button>
                </div>
                <p className="fine">{t('The message goes to the number already held by the portal.', 'पोर्टलकडे आधीपासून असलेल्या क्रमांकावरच संदेश जातो.')}</p>
                {sms !== undefined && <ExitBox id={id} />}
              </div>
              <Phone text={sms === false ? null : SMS[s.lang]} preview />
            </div>
          )}

          {step === 'away' && <Away />}

          {step === 'reply' && id && (
            <div className="stack">
              <h2>{t('Read the reply aloud', 'उत्तर मोठ्याने वाचून दाखवा')}</h2>
              <Question id={id} nav={nav} assisted />
              {s.cases[id].stage === 'sent' && <div className="actions"><Btn id="to-alert" onClick={to('alert')}>{t('Next: offer an alert', 'पुढे: संदेशाबद्दल विचारा')}</Btn></div>}
            </div>
          )}

          {step === 'entry' && id && <Entry id={id} next={to('correct')} back={to(s.cases[id].stage === 'replied' ? 'reply' : 'read')} />}

          {step === 'correct' && id && (
            s.cases[id].stage === 'resubmitted'
              ? <div className="stack"><Receipt id={id} /><ExitBox id={id} /></div>
              : <div className="stack"><Notice tone="amber" icon="people" title={t('Turn the screen to the applicant', 'स्क्रीन अर्जदाराकडे वळवा')}><p>{t('The applicant chooses and confirms. The operator does not confirm for them.', 'अर्जदार स्वतः निवडतात आणि खात्री करतात. ऑपरेटर त्यांच्या वतीने खात्री करत नाहीत.')}</p></Notice><Correction id={id} nav={nav} back={to(s.cases[id].stage === 'replied' ? 'reply' : 'read')} assisted /></div>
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
  if (s.session.step === 'alert' || (s.session.step === 'correct' && s.cases[id].stage === 'resubmitted')) return null
  return <><button type="button" id="quick-exit" aria-expanded={open} onClick={() => setOpen(!open)}>{t('Exit and clear', 'बाहेर पडा आणि माहिती पुसा')}</button>{open && <ExitBox id={id} />}</>
}

function ExitBox({ id }: { id: CaseId }) {
  const { s, do: go } = useStore(), t = useT()
  const c = s.cases[id], ref = c.receipt ?? c.reviewRef
  const refs = [c.reviewRef, c.receipt].filter(Boolean), key = refs.join(' '), handed = s.session.handedOver === key
  return (
    <section className="exit" id="exit-box">
      {ref && (
        <>
          <p>{t('Read this back to the applicant and hand it over in writing.', 'हे अर्जदाराला वाचून दाखवा आणि लिहून द्या.')}</p>
          {refs.map(r => <strong key={r}>{r}</strong>)}
          <label className="tick"><input type="checkbox" id="handed" checked={handed} onChange={e => go({ t: 'session', patch: { handedOver: e.target.checked ? key : '' } })} />{t('Read back and handed over', 'वाचून दाखवले आणि लिहून दिले')}</label>
        </>
      )}
      <Btn id="clear-session" icon="lock" disabled={!!ref && !handed} onClick={() => { go({ t: 'clearSession' }); window.scrollTo(0, 0) }}>{t('End session and clear this screen', 'काम संपवा आणि स्क्रीनवरील माहिती पुसा')}</Btn>
      <p className="fine">{t('Clears permission and everything on this computer. The question and any reply stay with the application.', 'परवानगी संपते आणि या संगणकावरील सर्व माहिती पुसली जाते. प्रश्न आणि आलेले उत्तर अर्जासोबत राहतात.')}</p>
    </section>
  )
}

function Phone({ text, preview }: { text: string | null; preview?: boolean }) {
  const t = useT()
  return (
    <figure className="phone">
      <div className="handset">
        <div className="lcd">{text ? <><small>{t('New message', 'नवीन संदेश')}</small><p>{text}</p></> : <p className="idle">{t('No message', 'संदेश नाही')}</p>}</div>
        <div className="keys" aria-hidden="true">{['', '', '', '1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((k, i) => <i key={i}>{k}</i>)}</div>
      </div>
      <figcaption>{preview ? t('What the applicant’s phone would show', 'अर्जदाराच्या फोनवर असे दिसेल') : t('The applicant’s phone, at home', 'घरी अर्जदाराचा फोन')}</figcaption>
    </figure>
  )
}

function Away() {
  const { s, do: go } = useStore(), t = useT()
  const waiting = (['assist', 'assistSeeded'] as const).filter(x => s.cases[x].stage === 'sent' || s.cases[x].stage === 'replied')
  const texted = waiting.some(x => s.cases[x].stage === 'replied' && s.cases[x].sms)
  return (
    <div className="with-phone">
      <div className="stack">
        <Notice tone="green" icon="lock" title={t('Session cleared', 'माहिती पुसली आहे')}><p>{t('Nothing from the last applicant is on this computer. Opening a case again needs new permission.', 'आधीच्या अर्जदाराची कोणतीही माहिती या संगणकावर नाही. पुन्हा उघडण्यासाठी नवीन परवानगी लागेल.')}</p></Notice>
        {waiting.map((id, n) => (
          <div className="stack" key={id}>
            {waiting.length > 1 && <h2>{s.cases[id].ref}</h2>}
            {s.cases[id].stage === 'sent' && <Preview><Btn kind="amber" id={n ? `demo-reply-${id}` : 'demo-reply-assist'} onClick={() => go({ t: 'reply', id })}>{t('Show officer’s reply', 'अधिकाऱ्याचे उत्तर दाखवा')}</Btn></Preview>}
            {s.cases[id].stage === 'replied' && (
          <>
            <p>{s.cases[id].sms ? t('The applicant gets one short message and comes back only now.', 'अर्जदाराला एक छोटा संदेश मिळतो आणि त्यानंतरच त्यांना परत यावे लागते.') : s.cases[id].sms === false ? t('The applicant chose no SMS. The reply waits with the application.', 'अर्जदाराने SMS नको असे सांगितले. उत्तर अर्जासोबत आहे.') : t('No SMS was set up. The reply waits with the application.', 'SMS ची निवड केलेली नाही. उत्तर अर्जासोबत आहे.')}</p>
            <div className="actions"><Btn id={n ? `returns-${id}` : 'returns'} icon="people" onClick={() => go({ t: 'session', patch: { step: 'permission2', caseId: id } })}>{t('The applicant returns', 'अर्जदार परत आले आहेत')}</Btn></div>
          </>
        )}
          </div>
        ))}
        <Btn kind="link" onClick={() => go({ t: 'session', patch: { step: 'start' } })}>{t('Start with another applicant', 'दुसऱ्या अर्जदारासोबत सुरू करा')}</Btn>
      </div>
      <Phone text={texted ? SMS[s.lang] : null} />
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
        <div><dt>{t('Income entered', 'नोंदवलेले उत्पन्न')}</dt><dd>{shown ? t('₹96,000 a year (ninety-six thousand rupees)', 'वार्षिक ₹96,000 (शहाण्णव हजार रुपये)') : <><span aria-hidden="true">₹ ••••••</span> <Btn kind="link" onClick={() => setShown(true)}>{t('Show to the applicant', 'अर्जदाराला दाखवा')}</Btn></>}</dd></div>
      </dl>
      <p className="fine">{t('This text view works without downloading the scan. The amount stays hidden until the applicant asks.', 'स्कॅन डाउनलोड न करता ही माहिती वाचता येते. अर्जदाराने सांगेपर्यंत रक्कम लपवलेली असते.')}</p>
      {wrong
        ? <Notice tone="rose" icon="stop" title={t('Do not resubmit yet', 'अजून पुन्हा सादर करू नका')}><p>{t('Correct the entry through the usual Aaple Sarkar process first. Nothing has been sent.', 'आधी आपले सरकार पोर्टलवरील नेहमीच्या प्रक्रियेने नोंद दुरुस्त करा. काहीही पाठवलेले नाही.')}</p><Btn kind="link" onClick={() => setWrong(false)}>{t('Check the entry again', 'नोंद पुन्हा तपासा')}</Btn></Notice>
        : <div className="choices" role="group"><button type="button" id="entry-ok" onClick={next}>{t('Yes, it is correct', 'हो, बरोबर आहे')}</button><button type="button" onClick={() => setWrong(true)}>{t('No, something is wrong', 'नाही, चूक आहे')}</button></div>}
      <Btn kind="link" onClick={back}>{t('Back to the officer’s words', 'अधिकाऱ्याच्या शब्दांकडे परत')}</Btn>
    </div>
  )
}
