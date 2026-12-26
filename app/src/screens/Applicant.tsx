import { useState } from 'react'
import { useStore, useT, outcomeFor } from '../store'
import type { CaseId } from '../engine/types'
import { Btn, Preview, Icon, Notice, Officer, Tag, Timeline } from '../ui'
import { Correction, Guidance, Question, Receipt, type Nav } from '../flows'

export function useNav(id: CaseId): Nav {
  const { do: go } = useStore()
  return {
    ask: () => { go({ t: 'usual', id, on: false }); go({ t: 'go', route: 'ask' }) },
    correct: () => { go({ t: 'usual', id, on: false }); go({ t: 'go', route: 'correct' }) },
    usual: () => { go({ t: 'usual', id, on: true }); go({ t: 'go', route: 'correct' }) },
  }
}

export function Status({ id }: { id: CaseId }) {
  const { s } = useStore(), t = useT(), stage = s.cases[id].stage
  if (stage === 'sent') return <Tag tone="navy">{t('Question sent, awaiting officer response', 'प्रश्न पाठवला, उत्तराची प्रतीक्षा')}</Tag>
  if (stage === 'replied') return <Tag tone="amber">{t('Officer’s reply is ready', 'अधिकाऱ्याचे उत्तर आले आहे')}</Tag>
  if (stage === 'resubmitted') return <Tag tone="green">{t('Resubmitted for review', 'तपासणीसाठी पुन्हा सादर')}</Tag>
  return <Tag tone="rose">{t('Returned for correction', 'दुरुस्तीसाठी परत आला आहे')}</Tag>
}

const Head = ({ title, id }: { title: string; id: CaseId }) => {
  const { s } = useStore(), t = useT(), c = s.cases[id]
  return (
    <div className="head">
      <p>{t('Income certificate', 'उत्पन्न प्रमाणपत्र')} · {t('Aaple Sarkar', 'आपले सरकार')} · {c.ref}</p>
      <h1>{title}</h1>
      <Status id={id} />
    </div>
  )
}

const ONLINE = ['unclear', 'code', 'clear', 'expired', 'seeded'] as const

export function Home() {
  const { s, do: go } = useStore(), t = useT()
  return (
    <div className="home">
      <div className="wrap">
        <section className="service">
          <h1>{t('Returned applications', 'परत आलेले अर्ज')}</h1>
          <p>{t('Open an application to see the officer’s remark and correct it, or ask the officer what is needed.', 'अधिकाऱ्याचा शेरा पाहून दुरुस्ती करण्यासाठी किंवा काय हवे ते विचारण्यासाठी अर्ज उघडा.')}</p>
          <ul>
            {ONLINE.map(id => {
              const c = s.cases[id]
              return (
                <li key={id}>
                  <button type="button" onClick={() => go({ t: 'scenario', id })}>
                    <span className="which"><b>{c.ref}</b><small>{t('Income certificate', 'उत्पन्न प्रमाणपत्र')} · {c.returnedOn}</small></span>
                    <q lang="en">{(c.reply?.text ?? c.remark).text}</q>
                    <Status id={id} /><Icon n="arrow" />
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
        <div className="side">
          <Lookup />
          <button type="button" className="tile" onClick={() => go({ t: 'go', route: 'assisted' })}><Icon n="people" /><span><b>{t('Assisted access', 'सेवा केंद्रातून मदत')}</b>{t('For Seva Kendra operators', 'सेवा केंद्रातील ऑपरेटरसाठी')}</span></button>
          <p className="tile note"><Icon n="lock" /><span>{t('AI sees only the officer’s remark, never your documents, income or application number.', 'AI ला फक्त अधिकाऱ्याचा शेरा दिसतो. तुमची कागदपत्रे, उत्पन्न किंवा अर्ज क्रमांक दिसत नाही.')}</span></p>
        </div>
      </div>
    </div>
  )
}

/** Opens an application by its number. Numbers belonging to assisted cases are not shown here. */
function Lookup() {
  const { s, do: go } = useStore(), t = useT()
  const [ref, setRef] = useState(''), [missing, setMissing] = useState(false)
  const open = () => {
    const id = ONLINE.find(x => s.cases[x].ref === ref.trim().toUpperCase())
    if (id) go({ t: 'scenario', id }); else setMissing(true)
  }
  return (
    <form className="lookup" onSubmit={e => { e.preventDefault(); open() }}>
      <h2><label htmlFor="lookup">{t('Find an application', 'अर्ज शोधा')}</label></h2>
      <input id="lookup" value={ref} autoComplete="off" placeholder="IC-103" aria-describedby="lookup-help" aria-invalid={missing} onChange={e => { setRef(e.target.value); setMissing(false) }} />
      <p id="lookup-help" role={missing ? 'alert' : undefined}>{missing ? t('No application with this number. Check it and try again.', 'या क्रमांकाचा अर्ज सापडला नाही. क्रमांक तपासून पुन्हा प्रयत्न करा.') : t('Enter your application number.', 'तुमचा अर्ज क्रमांक लिहा.')}</p>
      <button type="submit" id="lookup-go" disabled={!ref.trim()}>{t('Open application', 'अर्ज उघडा')}</button>
    </form>
  )
}

export function MyApplication() {
  const { s, do: go } = useStore(), t = useT()
  const id = s.scenario, c = s.cases[id], nav = useNav(id), o = outcomeFor(s, id)
  const quotes = !c.reply && c.viewed && o.kind === 'explain' && !o.bypassed ? o.quotes : []
  const hideRemark = o.kind === 'explain' && o.bypassed && c.viewed && !c.reviewRef // shown side by side instead
  return (
    <div className="wrap page-body">
      <Head id={id} title={t('My application', 'माझा अर्ज')} />
      <div className="columns">
        <div className="stack">
          {!hideRemark && <Officer text={c.remark} quotes={quotes} />}
          {!c.viewed ? (
            <>
              <dl className="facts">
                <div><dt>{t('Service', 'सेवा')}</dt><dd>{t('Income certificate', 'उत्पन्न प्रमाणपत्र')}</dd></div>
                <div><dt>{t('Portal', 'पोर्टल')}</dt><dd>{t('Aaple Sarkar', 'आपले सरकार')}</dd></div>
                <div><dt>{t('Returned on', 'परत आल्याची तारीख')}</dt><dd>{c.returnedOn}</dd></div>
                <div><dt>{t('Flagged part', 'शेरा असलेला भाग')}</dt><dd>{c.proofType[s.lang]}</dd></div>
              </dl>
              <p>{t('You can correct this same application. Your remark stays exactly as the officer wrote it.', 'तुम्ही हाच अर्ज दुरुस्त करू शकता. शेरा अधिकाऱ्याने लिहिला तसाच राहतो.')}</p>
              <div className="actions"><Btn id="understand" icon="arrow" onClick={() => go({ t: 'view', id })}>{t('Understand the remark', 'शेरा समजून घ्या')}</Btn></div>
            </>
          ) : c.stage === 'resubmitted' ? <Receipt id={id} />
            : c.stage === 'replied' ? (
              <>
                <Officer text={c.reply!.text} kind="reply" at={c.reply!.at} />
                <Guidance id={id} nav={nav} />
              </>
            ) : c.stage === 'sent' ? (
              <Notice tone="navy" icon="ask" title={t('Question sent, awaiting officer response', 'प्रश्न पाठवला, अधिकाऱ्याच्या उत्तराची प्रतीक्षा')}>
                <p>{t('Your question stays with this application.', 'तुमचा प्रश्न या अर्जासोबत राहतो.')}</p>
                <Btn kind="link" onClick={nav.ask}>{t('See the question', 'प्रश्न पाहा')}</Btn>
              </Notice>
            ) : <Guidance id={id} nav={nav} />}
          {id === 'expired' && c.stage === 'returned' && c.viewed && <FailurePicker />}
        </div>
        <Timeline id={id} />
      </div>
    </div>
  )
}

function FailurePicker() {
  const { s, do: go } = useStore(), t = useT()
  return (
    <Preview more>
      <label htmlFor="failure">{t('Which check should fail?', 'कोणती तपासणी अयशस्वी व्हावी?')}</label>
      <select id="failure" value={s.failure} onChange={e => go({ t: 'failure', type: e.target.value as typeof s.failure })}>
        <option value="expiry">{t('The rule has expired', 'नियमाची मुदत संपली')}</option>
        <option value="source">{t('The source cannot be confirmed', 'स्रोत पडताळता आला नाही')}</option>
        <option value="service">{t('The rule is for another service', 'नियम दुसऱ्या सेवेसाठी आहे')}</option>
        <option value="field">{t('The rule is for another part', 'नियम दुसऱ्या भागासाठी आहे')}</option>
        <option value="status">{t('Staff disabled the rule', 'कर्मचाऱ्यांनी नियम बंद केला')}</option>
      </select>
    </Preview>
  )
}

export function Ask() {
  const { s } = useStore(), t = useT(), id = s.scenario, c = s.cases[id]
  return (
    <div className="wrap page-body">
      <Head id={id} title={t('Ask the officer', 'अधिकाऱ्याला विचारा')} />
      <div className="columns">
        <div className="stack"><Officer text={c.remark} /><Question key={id} id={id} nav={useNav(id)} /></div>
        <Timeline id={id} />
      </div>
    </div>
  )
}

export function Correct() {
  const { s, do: go } = useStore(), t = useT(), id = s.scenario
  return (
    <div className="wrap page-body">
      <Head id={id} title={t('Correct the attachment', 'जोडलेले कागदपत्र दुरुस्त करा')} />
      <div className="columns">
        <Correction key={id} id={id} nav={useNav(id)} back={() => go({ t: 'go', route: 'application' })} />
        <Timeline id={id} />
      </div>
    </div>
  )
}
