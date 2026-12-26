import { useState } from 'react'
import { outcomeFor, useStore, useT } from '../store'
import type { Field } from '../engine/types'
import { FIELDS, NOTIFIED_DAYS, isExample } from '../engine/cases'
import { CHECKLIST, HELPLINE, INCOME_NOTE, PORTAL } from '../service'
import { Sky } from '../art'
import { Status } from '../screens/Applicant'
import { Btn, SudhaarName, nextStep, useRead } from '../ui'
import { REGISTER, SERVICES, formOf } from './facts'

type Open = { open: (service: string) => void }
const useMine = () => { const all = Object.values(useStore().s.cases); return [...all.filter(c => c.via === 'online' && !isExample(c.id)).reverse(), ...all.filter(c => isExample(c.id))] }
/** Lower case, with Marathi and Latin digits treated alike. */
const plain = (x: string) => x.toLowerCase().replace(/[०-९]/g, d => String(d.charCodeAt(0) - 0x966)).trim()

function ServiceList({ find = '', open }: Open & { find?: string }) {
  const { s } = useStore(), t = useT(), words = plain(find).split(/\s+/)
  const found = SERVICES.filter(x => words.every(w => plain(`${x.name.en} ${x.name.mr}`).includes(w)))
  return (
    <div role="status">
      {found.length ? <ul className="service-list">{found.map(x => (
        <li key={x.id}><button type="button" data-service={x.id} onClick={() => open(x.id)}><b>{x.name[s.lang]}</b><span>{t(`${x.days} days`, `${x.days} दिवस`)}</span></button></li>
      ))}</ul> : <p className="none">{t('No service by that name here. Try “income” or “caste”.', 'या नावाची सेवा इथे नाही. ‘उत्पन्न’ किंवा ‘जात’ लिहून पाहा.')}</p>}
    </div>
  )
}

/** Finds an application by its number and opens its file. */
function Track() {
  const { s, do: go } = useStore(), t = useT(), [ref, setRef] = useState(''), [missing, setMissing] = useState(false)
  const find = () => { const c = Object.values(s.cases).find(x => plain(x.ref) === plain(ref)); if (c) go({ t: 'scenario', id: c.id }); else setMissing(true) }
  return (
    <section className="track">
      <h2>{t('Track your application', 'तुमचा अर्ज कुठे आहे?')}</h2>
      <form onSubmit={e => { e.preventDefault(); find() }}>
        <label htmlFor="track">{t('Application number', 'अर्ज क्रमांक')}</label>
        <div><input id="track" value={ref} autoComplete="off" placeholder="IC-104" aria-invalid={missing} aria-describedby={missing ? 'track-no' : undefined} onChange={e => { setRef(e.target.value); setMissing(false) }} /><button type="submit" className="btn primary" id="track-go" disabled={!ref.trim()}>{t('Track', 'शोधा')}</button></div>
      </form>
      {missing && <div role="alert" id="track-no"><p className="error">{t('No application with that number here.', 'या क्रमांकाचा अर्ज इथे नाही.')}</p><Btn kind="link" id="track-add" onClick={() => go({ t: 'go', route: 'add' })}>{t('Add it from the officer’s remark', 'अधिकाऱ्याच्या शेऱ्यावरून जोडा')}</Btn></div>}
      <p className="call"><b>{HELPLINE}</b><span>{t('Helpline, day and night', 'हेल्पलाइन, दिवसरात्र')}</span></p>
    </section>
  )
}

export function Home({ open }: Open) {
  const { do: go } = useStore(), t = useT(), [find, setFind] = useState('')
  const back = useMine().filter(c => c.stage === 'returned' || c.stage === 'replied')
  return (
    <div className="home">
      <div className="hero">
        <Sky />
        <div className="wrap">
          <h1>{t('Which service do you need?', 'तुम्हाला कोणती सेवा हवी आहे?')}</h1>
          <div className="search"><input id="search" type="search" value={find} autoComplete="off" aria-label={t('Search services', 'सेवा शोधा')} placeholder={t('Income certificate', 'उत्पन्न प्रमाणपत्र')} onChange={e => setFind(e.target.value)} /></div>
        </div>
      </div>
      <div className="wrap lift">
        <div className="sheet-card front">
          {back.length > 0 && !find && (
            <section className="attention" id="attention">
              <h2>{t('Sent back to you', 'तुमच्याकडे परत आलेले अर्ज')}</h2>
              <ul>{back.map(c => <li key={c.id}><span><b>{t('Income certificate', 'उत्पन्न प्रमाणपत्र')}</b> <small>{c.ref}{formOf(c) && `, ${formOf(c)!.name}`}</small></span><Status c={c} /><button type="button" className="btn primary" data-view={c.id} aria-label={t(`View correction, ${c.ref}`, `दुरुस्ती पाहा, ${c.ref}`)} onClick={() => go({ t: 'scenario', id: c.id })}>{t('View correction', 'दुरुस्ती पाहा')}</button></li>)}</ul>
            </section>
          )}
          <section><h2>{t('Services available online', 'ऑनलाइन उपलब्ध सेवा')}</h2><ServiceList find={find} open={open} /></section>
          <div className="rail">
            <Track />
          </div>
        </div>
      </div>
      <div className="wrap page-body">
        <section className="block columns3">
          <div><h2>{t('Application sent back?', 'अर्ज परत आला?')}</h2><p>{t('Open it. Sudhaar explains the officer’s remark there and helps you correct it.', 'तो उघडा. सुधार तिथेच अधिकाऱ्याचा शेरा समजावते आणि दुरुस्तीला मदत करते.')}</p><button type="button" className="text-link" onClick={() => go({ t: 'go', route: 'mine' })}>{t('My applications', 'माझे अर्ज')}</button></div>
          <div><h2>{t('Can’t do this alone?', 'एकट्याने जमत नाही?')}</h2><p>{t('A Seva Kendra operator can apply for you, read a remark aloud and send your question.', 'सेवा केंद्रातील ऑपरेटर तुमच्यासाठी अर्ज करू शकतात, शेरा वाचून दाखवू शकतात आणि प्रश्न पाठवू शकतात.')}</p><button type="button" className="text-link" onClick={() => go({ t: 'go', route: 'assisted' })}>{t('Seva Kendra', 'सेवा केंद्र')}</button></div>
          <div><h2>{t('Taking too long?', 'खूप वेळ लागतोय?')}</h2><p>{t('Every service has a time limit. If it passes without a decision, you can appeal.', 'प्रत्येक सेवेला मुदत आहे. ती संपूनही निर्णय न झाल्यास तुम्ही अपील करू शकता.')}</p><button type="button" className="text-link" onClick={() => go({ t: 'go', route: 'help' })}>{t('Help and rights', 'मदत आणि हक्क')}</button></div>
        </section>
      </div>
    </div>
  )
}

export function Services({ open }: Open) {
  const { s } = useStore(), t = useT()
  return (
    <div className="wrap page-body services">
      <div className="head"><h1>{t('Revenue Department services', 'महसूल विभागाच्या सेवा')}</h1><p>{t('How long each one may take, who decides, and whom to appeal to.', 'किती दिवस लागू शकतात, निर्णय कोण घेते आणि अपील कोणाकडे करायचे.')}</p></div>
      <div className="scroll" tabIndex={0} role="region" aria-label={t('Services', 'सेवा')}>
        <table className="register">
          <thead><tr><th scope="col">{t('Service', 'सेवा')}</th><th scope="col">{t('Time limit', 'मुदत')}</th><th scope="col">{t('Decided by', 'निर्णय अधिकारी')}</th><th scope="col">{t('First appeal', 'पहिले अपील')}</th><th scope="col">{t('Second appeal', 'दुसरे अपील')}</th></tr></thead>
          <tbody>{SERVICES.map(x => <tr key={x.id}><th scope="row"><button type="button" className="text-link" data-service={x.id} onClick={() => open(x.id)}>{x.name[s.lang]}</button></th><td>{t(`${x.days} days`, `${x.days} दिवस`)}</td><td>{x.officer[s.lang]}</td><td>{x.first[s.lang]}</td><td>{x.second[s.lang]}</td></tr>)}</tbody>
        </table>
      </div>
      <p className="fine"><a href={REGISTER.url} target="_blank" rel="noreferrer">{t('Source: notified services on the official portal', 'स्रोत: अधिकृत पोर्टलवरील अधिसूचित सेवा')}</a>, {REGISTER.checked}. {t('Some Revenue services are not listed here.', 'महसूल विभागाच्या काही सेवा इथे दिलेल्या नाहीत.')}</p>
    </div>
  )
}

export function Service({ id }: { id: string }) {
  const { s, do: go } = useStore(), t = useT(), x = SERVICES.find(y => y.id === id) ?? SERVICES[0], income = x.id === 'income'
  return (
    <>
      <div className="band"><div className="wrap">
        <button type="button" className="back" onClick={() => go({ t: 'go', route: 'services' })}>{t('Services', 'सेवा')}</button>
        <h1>{x.name[s.lang]}</h1>
        <p className="lead">{t('Revenue Department', 'महसूल विभाग')}</p>
      </div></div>
      <div className="wrap page-body service">
        <dl className="facts four">
          {income && <div><dt>{t('Fee', 'शुल्क')}</dt><dd>₹20</dd></div>}
          <div><dt>{t('Time limit', 'मुदत')}</dt><dd>{t(`${x.days} days`, `${x.days} दिवस`)}</dd></div>
          <div><dt>{t('Decided by', 'निर्णय अधिकारी')}</dt><dd>{x.officer[s.lang]}</dd></div>
          <div><dt>{t('Appeal to', 'अपील')}</dt><dd>{x.first[s.lang]}</dd></div>
        </dl>
        {income ? (
          <>
            <div className="actions"><Btn id="start-apply" onClick={() => go({ t: 'go', route: 'apply' })}>{t('Apply', 'अर्ज करा')}</Btn></div>
            <section className="block">
              <h2>{t('Keep these ready', 'हे तयार ठेवा')}</h2>
              <div className="columns3">
                {(['identity_proof', 'address_proof', 'age_proof'] as Field[]).map(f => <div key={f}><h3>{FIELDS[f][s.lang]}</h3><p className="fine">{CHECKLIST[f]!.rule[s.lang]}</p><ul className="plain">{CHECKLIST[f]!.items.map(i => <li key={i.en}>{i[s.lang]}</li>)}</ul></div>)}
              </div>
              <h3>{FIELDS.income_proof[s.lang]}</h3><p>{INCOME_NOTE[s.lang]}</p>
            </section>
          </>
        ) : (
          <div className="actions"><a className="btn plain" href={PORTAL} target="_blank" rel="noreferrer">{t('Apply on the official portal', 'अधिकृत पोर्टलवर अर्ज करा')}</a><Btn kind="link" onClick={() => go({ t: 'go', route: 'services' })}>{t('See other services', 'इतर सेवा पाहा')}</Btn></div>
        )}
        {income && NOTIFIED_DAYS === x.days && <p className="fine">{t('A Seva Kendra may add its own service charge. Ask for a receipt.', 'सेवा केंद्राचे सेवा शुल्क वेगळे असू शकते. पावती मागा.')}</p>}
      </div>
    </>
  )
}

export function Mine() {
  const { s, do: go } = useStore(), t = useT(), show = useRead(), mine = useMine()
  return (
    <div className="wrap page-body mine">
      <div className="head"><h1>{t('My applications', 'माझे अर्ज')}</h1></div>
      {mine.length > 0 ? <ul className="list" id="mine">
        {mine.map(c => {
          const sudhaar = c.stage !== 'resubmitted' && c.stage !== 'issued', said = c.reply?.text ?? c.remark
          return (
            <li key={c.id}>
              <button type="button" data-case={c.id} onClick={() => go({ t: 'scenario', id: c.id })}>
                <span className="which"><b>{t('Income certificate', 'उत्पन्न प्रमाणपत्र')}</b><small>{c.ref}{formOf(c) && `, ${formOf(c)!.name}`}</small></span>
                <span className="what"><Status c={c} />{said.text && c.stage !== 'issued' && <q>{show(said.text, said.reading).text}</q>}</span>
                <span className="todo">{sudhaar && <SudhaarName />}<b>{nextStep(c, outcomeFor(s, c.id), t).title}</b></span>
              </button>
            </li>
          )
        })}
      </ul> : <p className="none">{t('No applications here yet.', 'इथे अजून एकही अर्ज नाही.')}</p>}
      <div className="under-list">
        {s.cases.seeded?.stage === 'returned' && <p className="fine">{t('These are examples. IC-105 has wrong advice on purpose, to show how to report it.', 'हे नमुना अर्ज आहेत. चूक कशी कळवायची हे दाखवण्यासाठी IC-105 मध्ये मुद्दाम चुकीची सूचना आहे.')}</p>}
        <div className="actions"><Btn id="new-apply" onClick={() => go({ t: 'go', route: 'apply' })}>{t('New application', 'नवीन अर्ज')}</Btn><Btn kind="plain" id="to-add" onClick={() => go({ t: 'go', route: 'add' })}>{t('Add one made elsewhere', 'दुसरीकडे केलेला अर्ज जोडा')}</Btn></div>
      </div>
    </div>
  )
}
