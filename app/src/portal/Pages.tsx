import { SudhaarMark } from '../logo'
import { useRef, useState } from 'react'
import { outcomeFor, useStore, useT } from '../store'
import type { Application, Field, L } from '../engine/types'
import { FIELDS, NOTIFIED_DAYS, isExample } from '../engine/cases'
import { CHECKLIST, HELPLINE, INCOME_NOTE, PORTAL } from '../service'
import { Sky } from '../art'
import { Status } from '../screens/Applicant'
import { Btn, nextStep, useRead } from '../ui'
import { Icon, type IconName } from './Icon'
import { sending } from './Submitted'
import { ALSO, REGISTER, SERVICES, formOf } from './facts'

type Open = { open: (service: string) => void }
const useMine = () => { const all = Object.values(useStore().s.cases); return [...all.filter(c => c.via === 'online' && !isExample(c.id)).reverse(), ...all.filter(c => isExample(c.id))] }
/** Lower case, with Marathi and Latin digits treated alike. */
const plain = (x: string) => x.toLowerCase().replace(/[०-९]/g, d => String(d.charCodeAt(0) - 0x966)).trim()

/** Services whose name, or another word for it, holds every word typed. */
const lookUp = (find: string) => { const words = plain(find).split(/\s+/); return SERVICES.filter(x => words.every(w => plain(`${x.name.en} ${x.name.mr} ${ALSO[x.id]}`).includes(w))) }
const byRef = (cases: Application[], ref: string) => cases.find(c => plain(c.ref) === plain(ref))

function ServiceList({ find, open }: Open & { find: string }) {
  const { s, do: go } = useStore(), t = useT(), found = lookUp(find), file = byRef(Object.values(s.cases), find)
  return (
    <div role="status">
      {file || found.length ? <ul className="service-list">
        {file && <li><button type="button" data-found={file.id} onClick={() => go({ t: 'scenario', id: file.id })}><b>{t(`Application ${file.ref}`, `अर्ज ${file.ref}`)}</b><Status c={file} /></button></li>}
        {found.map(x => <li key={x.id}><button type="button" data-service={x.id} onClick={() => open(x.id)}><b>{x.name[s.lang]}</b><span>{t(`${x.days} days`, `${x.days} दिवस`)}</span></button></li>)}
      </ul> : <p className="none">{t('No service by that name here. Try “income” or “caste”.', 'या नावाची सेवा इथे नाही. ‘उत्पन्न’ किंवा ‘जात’ लिहून पाहा.')}</p>}
    </div>
  )
}

/** Finds an application by its number and opens its file. */
function Track() {
  const { s, do: go } = useStore(), t = useT(), [ref, setRef] = useState(''), [missing, setMissing] = useState(false)
  const find = () => { const c = byRef(Object.values(s.cases), ref); if (c) go({ t: 'scenario', id: c.id }); else setMissing(true) }
  return (
    <section className="track">
      <h2>{t('Track your application', 'तुमचा अर्ज कुठे आहे?')}</h2>
      <form {...sending(find)}>
        <label htmlFor="track">{t('Application number', 'अर्ज क्रमांक')}</label>
        <div><input id="track" value={ref} autoComplete="off" placeholder="IC-104" aria-invalid={missing} aria-describedby={missing ? 'track-no' : undefined} onChange={e => { setRef(e.target.value); setMissing(false) }} /><button type="submit" className="btn primary" id="track-go"><Icon name="track" />{t('Track', 'शोधा')}</button></div>
      </form>
      {missing && <div role="alert" id="track-no"><p className="error">{ref.trim() ? t('No application with that number here.', 'या क्रमांकाचा अर्ज इथे नाही.') : t('Enter your application number, such as IC-104.', 'तुमचा अर्ज क्रमांक लिहा, जसे IC-104.')}</p><Btn kind="link" id="track-add" onClick={() => go({ t: 'go', route: 'add' })}>{t('Add it from the officer’s remark', 'अधिकाऱ्याच्या शेऱ्यावरून जोडा')}</Btn></div>}
      <p className="call"><Icon name="phone" /><b>{HELPLINE}</b><span>{t('Helpline, day and night', 'हेल्पलाइन, दिवसरात्र')}</span></p>
    </section>
  )
}

const GROUPS: { icon: IconName; name: L; ids: string[] }[] = [
  { icon: 'income', name: { en: 'Income and caste', mr: 'उत्पन्न आणि जात' }, ids: ['income', 'caste', 'ncl'] },
  { icon: 'home', name: { en: 'Residence', mr: 'रहिवास' }, ids: ['domicile', 'residence'] },
  { icon: 'land', name: { en: 'Land and farming', mr: 'जमीन आणि शेती' }, ids: ['rights', 'landless'] },
  { icon: 'senior', name: { en: 'Senior citizens', mr: 'ज्येष्ठ नागरिक' }, ids: ['senior'] },
]

export function Home({ open }: Open) {
  const { s, do: go } = useStore(), t = useT(), [find, setFind] = useState(''), box = useRef<HTMLDivElement>(null)
  const back = useMine().filter(c => c.stage === 'returned' || c.stage === 'replied')
  const track = () => { const f = box.current?.querySelector<HTMLInputElement>('#track'); f?.scrollIntoView({ block: 'center' }); f?.focus({ preventScroll: true }) }
  const first = () => { const file = byRef(Object.values(s.cases), find), [x] = find.trim() ? lookUp(find) : []; if (file) go({ t: 'scenario', id: file.id }); else if (x) open(x.id) }
  const tasks: [IconName, string, string, () => void, number?][] = [
    ['apply', 'apply', t('Apply for a certificate', 'प्रमाणपत्रासाठी अर्ज करा'), () => open('income')],
    ['correct', 'mine', t('Correct a returned application', 'परत आलेला अर्ज दुरुस्त करा'), () => go({ t: 'go', route: 'mine' }), back.length],
    ['track', 'track', t('Track an application', 'अर्ज कुठे आहे ते पाहा'), track],
    ['papers', 'services', t('Time limits and officers', 'मुदत आणि अधिकारी'), () => go({ t: 'go', route: 'services' })],
    ['kendra', 'assisted', t('Get help at a Seva Kendra', 'सेवा केंद्रात मदत घ्या'), () => go({ t: 'go', route: 'assisted' })],
    ['rights', 'help', t('Your rights and appeals', 'तुमचे हक्क आणि अपील'), () => go({ t: 'go', route: 'help' })],
  ]
  return (
    <div className="home" ref={box}>
      <div className="hero">
        <Sky />
        <div className="wrap">
          <h1>{t('Which service do you need?', 'तुम्हाला कोणती सेवा हवी आहे?')}</h1>
          <form className="search" role="search" {...sending(first)}><Icon name="track" /><input id="search" type="search" value={find} autoComplete="off" aria-label={t('Search services', 'सेवा शोधा')} placeholder={t('Income certificate', 'उत्पन्न प्रमाणपत्र')} onChange={e => setFind(e.target.value)} /></form>
        </div>
      </div>
      <div className="wrap lift">
        {find.trim() ? <div className="sheet-card front results"><section><h2>{t('Services', 'सेवा')}</h2><ServiceList find={find} open={open} /></section></div> : (
          <nav className="tasks" aria-label={t('What do you want to do?', 'तुम्हाला काय करायचे आहे?')}><ul>{tasks.map(([icon, key, label, act, n]) => <li key={key}><button type="button" data-task={key} onClick={act}><Icon name={icon} /><span>{label}</span>{!!n && <b className="count">{n}<span className="hide"> {t('waiting for you', 'तुमची वाट पाहत आहेत')}</span></b>}</button></li>)}</ul></nav>
        )}
      </div>
      <div className="wrap front-body">
          {back.length > 0 && (
            <section className="attention" id="attention">
              <h2>{t('Sent back to you', 'तुमच्याकडे परत आलेले अर्ज')}</h2>
              <ul>{back.map(c => <li key={c.id}><span><b>{t('Income certificate', 'उत्पन्न प्रमाणपत्र')}</b> <small>{c.ref}{formOf(c) && `, ${formOf(c)!.name}`}</small></span><Status c={c} /><button type="button" className="btn primary" data-view={c.id} aria-label={t(`View correction, ${c.ref}`, `दुरुस्ती पाहा, ${c.ref}`)} onClick={() => go({ t: 'scenario', id: c.id })}><Icon name="correct" /><span>{t('View correction', 'दुरुस्ती पाहा')}</span></button></li>)}</ul>
            </section>
          )}
        <div className="rail"><Track /></div>
          {!find.trim() && <section className="groups">
            <h2>{t('Services available online', 'ऑनलाइन उपलब्ध सेवा')}</h2>
            <div>{GROUPS.map(g => <GroupRow key={g.icon} g={g} open={open} />)}</div>
          </section>}
      </div>
    </div>
  )
}
/** One row of the directory. The time limit is the promise the Act makes, so every service shows its own. */
function GroupRow({ g, open }: Open & { g: typeof GROUPS[number] }) {
  const { s } = useStore(), t = useT()
  return (
    <section className="group">
      <h3><Icon name={g.icon} />{g.name[s.lang]}</h3>
      <ul>{g.ids.map(id => SERVICES.find(x => x.id === id)!).map(x => <li key={x.id}><button type="button" data-service={x.id} onClick={() => open(x.id)}><b>{x.name[s.lang]}</b><span><strong>{x.days}</strong> {t('days', 'दिवस')}</span></button></li>)}</ul>
    </section>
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
            <div className="actions"><Btn icon="apply" id="start-apply" onClick={() => go({ t: 'go', route: 'apply' })}>{t('Apply', 'अर्ज करा')}</Btn></div>
            <section className="block">
              <h2>{t('Keep these ready', 'हे तयार ठेवा')}</h2>
              <div className="columns3">
                {(['identity_proof', 'address_proof', 'age_proof'] as Field[]).map(f => <div key={f}><h3>{FIELDS[f][s.lang]}</h3><p className="fine">{CHECKLIST[f]!.rule[s.lang]}</p><ul className="plain">{CHECKLIST[f]!.items.map(i => <li key={i.en}>{i[s.lang]}</li>)}</ul></div>)}
              </div>
              <h3>{FIELDS.income_proof[s.lang]}</h3><p>{INCOME_NOTE[s.lang]}</p>
            </section>
          </>
        ) : (
          <div className="actions"><a className="btn plain" href={PORTAL} target="_blank" rel="noreferrer"><Icon name="out" /><span>{t('Apply on the official portal', 'अधिकृत पोर्टलवर अर्ज करा')}</span></a><Btn kind="link" onClick={() => go({ t: 'go', route: 'services' })}>{t('See other services', 'इतर सेवा पाहा')}</Btn></div>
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
                <span className="todo">{sudhaar && <SudhaarMark />}<b>{nextStep(c, outcomeFor(s, c.id), t).title}</b></span>
              </button>
            </li>
          )
        })}
      </ul> : <p className="none">{t('No applications here yet.', 'इथे अजून एकही अर्ज नाही.')}</p>}
      <div className="under-list">
        {s.cases.seeded?.stage === 'returned' && <p className="fine">{t('These are examples. IC-105 has wrong advice on purpose, to show how to report it.', 'हे नमुना अर्ज आहेत. चूक कशी कळवायची हे दाखवण्यासाठी IC-105 मध्ये मुद्दाम चुकीची सूचना आहे.')}</p>}
        <div className="actions"><Btn icon="apply" id="new-apply" onClick={() => go({ t: 'go', route: 'apply' })}>{t('New application', 'नवीन अर्ज')}</Btn><Btn icon="plus" kind="plain" id="to-add" onClick={() => go({ t: 'go', route: 'add' })}>{t('Add one made elsewhere', 'दुसरीकडे केलेला अर्ज जोडा')}</Btn></div>
      </div>
    </div>
  )
}
