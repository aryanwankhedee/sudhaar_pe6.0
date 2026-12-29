import { Icon, type IconName } from './Icon'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useStore, useT, withOffice, type Route } from '../store'
import { Display, Footer, NoticeLine, useKeepFocus, type Look } from '../App'
import { LangSwitch, PortalName } from '../ui'
import { Add, Slip } from '../screens/Applicant'
import { Assisted } from '../screens/Assisted'
import { Console } from '../screens/Console'
import { Help } from '../screens/Help'
import { How } from '../screens/How'
import { Office } from '../screens/Office'
import { Together } from '../screens/Together'
import { HELPLINE } from '../service'
import { Apply } from './Apply'
import { Submitted } from './Submitted'
import { SERVICES } from './facts'
import { File } from './File'
import { Home, Mine, Service, Services } from './Pages'

const STAFF: Route[] = ['assisted', 'office', 'console', 'together']
const FILE: Route[] = ['application', 'ask', 'correct']

function Masthead({ wide, children }: { wide?: boolean; children?: ReactNode }) {
  const { s, do: go } = useStore(), t = useT()
  return (
    <header className="top masthead">
      <div className={`wrap ${wide ? 'wide' : ''}`}>
        <button type="button" className="brand" onClick={() => go({ t: 'go', route: 'home' })}><b><PortalName /></b><small>{t('Right to Public Services, Maharashtra', 'लोकसेवा हक्क, महाराष्ट्र')}</small></button>
        <LangSwitch value={s.lang} onChange={lang => go({ t: 'lang', lang })} label={t('Language', 'भाषा')} />
      </div>
      {children}
    </header>
  )
}

/** Every page again, at the foot of each page. */
function SiteMap() {
  const { do: go } = useStore(), t = useT()
  const cols: [string, [string, Route][]][] = [
    [t('Services', 'सेवा'), [[t('All services', 'सर्व सेवा'), 'services'], [t('Apply for an income certificate', 'उत्पन्न प्रमाणपत्रासाठी अर्ज'), 'apply']]],
    [t('Applications', 'अर्ज'), [[t('My applications', 'माझे अर्ज'), 'mine'], [t('Add an application', 'अर्ज जोडा'), 'add']]],
    [t('Help', 'मदत'), [[t('Your rights and appeals', 'तुमचे हक्क आणि अपील'), 'help'], [t('How Sudhaar decides', 'सुधार निर्णय कसा घेते'), 'how'], [t('Seva Kendra', 'सेवा केंद्र'), 'assisted']]],
  ]
  return (
    <nav className="site-map" aria-label={t('All pages', 'सर्व पाने')}><div className="wrap">
      {cols.map(([name, links]) => <div key={name}><h2>{name}</h2><ul>{links.map(([label, r]) => <li key={r}><button type="button" onClick={() => go({ t: 'go', route: r })}>{label}</button></li>)}</ul></div>)}
      <div><h2>{t('Helpline', 'हेल्पलाइन')}</h2><p>{HELPLINE}</p><p>{t('Day and night', 'दिवसरात्र')}</p></div>
    </div></nav>
  )
}

/** Everything a citizen can open. Used as the main site and as the phone in the side-by-side view. */
function Citizen() {
  const { s, do: go } = useStore(), t = useT(), service = SERVICES.some(x => x.id === s.service) ? s.service! : 'income'
  const id = s.scenario && s.cases[s.scenario] ? s.scenario : null, inFile = FILE.includes(s.route)
  const open = (name: string) => go({ t: 'go', route: 'service', service: name })
  const nav: [Route, string, Route[]][] = [
    ['home', t('Home', 'मुखपृष्ठ'), []], ['services', t('Services', 'सेवा'), ['service', 'apply']],
    ['mine', t('My applications', 'माझे अर्ज'), [...FILE, 'slip', 'add']], ['help', t('Help', 'मदत'), ['how']],
  ]
  const list: [string, Route] = [t('My applications', 'माझे अर्ज'), 'mine'], all: [string, Route] = [t('Services', 'सेवा'), 'services']
  const serviceName = SERVICES.find(x => x.id === service)!.name[s.lang], income = t('Income certificate', 'उत्पन्न प्रमाणपत्र'), ref = id ? s.cases[id].ref : ''
  // The page itself comes last and is not a link.
  const trail: [string, Route?][] = {
    services: [[all[0]]], service: [all, [serviceName]], apply: [all, [income, 'service'], [t('Apply', 'अर्ज करा')]], mine: [[list[0]]], add: [list, [t('Add an application', 'अर्ज जोडा')]],
    application: id ? [list, [ref]] : [[list[0]]], ask: id ? [list, [ref]] : [[list[0]]], correct: id ? [list, [ref]] : [[list[0]]], slip: id ? [list, [ref, 'application'], [t('Slip', 'चिठ्ठी')]] : [[list[0]]],
    help: [[t('Help', 'मदत')]], how: [[t('Help', 'मदत'), 'help'], [t('How Sudhaar decides', 'सुधार निर्णय कसा घेते')]],
  }[s.route as string] as [string, Route?][] ?? []
  return (
    <>
      <Masthead>
        <nav className="menu" aria-label={t('Main', 'मुख्य')}><div className="wrap">{nav.map(([r, label, also]) => <button type="button" key={r} data-nav={r} aria-current={s.route === r || also.includes(s.route) ? 'page' : undefined} onClick={() => go({ t: 'go', route: r })}>{label}</button>)}</div></nav>
      </Masthead>
      {trail.length > 0 && <nav className="crumbs" aria-label={t('You are here', 'तुम्ही इथे आहात')}><ol className="wrap">
        <li><button type="button" onClick={() => go({ t: 'go', route: 'home' })}>{t('Home', 'मुखपृष्ठ')}</button></li>
        {trail.map(([label, r]) => <li key={label}>{r ? <button type="button" data-crumb={r} onClick={() => go({ t: 'go', route: r })}>{label}</button> : <span aria-current="page">{label}</span>}</li>)}
      </ol></nav>}
      <div key={(inFile ? 'file' : s.route) + s.scenario} className="arrive">
        {inFile && id ? <File id={id} /> : s.route === 'slip' && id ? <div className="wrap page-body"><Slip id={id} back={() => go({ t: 'go', route: 'application' })} /></div>
          : s.route === 'services' ? <Services open={open} /> : s.route === 'service' ? <Service id={service} /> : s.route === 'apply' ? <Apply />
          : s.route === 'mine' || inFile || s.route === 'slip' ? <Mine /> : s.route === 'add' ? <Add /> : s.route === 'help' ? <Help /> : s.route === 'how' ? <How /> : <Home open={open} />}
      </div>
      <Submitted />
    </>
  )
}

/** Who is using the portal. Staff see the same applications from their own side. */
function Role() {
  const { s, do: go } = useStore(), t = useT(), box = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const away = (e: Event) => { if (box.current?.open && (!(e.target instanceof Node && box.current.contains(e.target)) || (e instanceof KeyboardEvent && e.key === 'Escape'))) box.current.open = false }
    document.addEventListener('click', away); document.addEventListener('keydown', away)
    return () => { document.removeEventListener('click', away); document.removeEventListener('keydown', away) }
  }, [])
  const waiting = Object.values(s.cases).filter(withOffice).length
  const roles: [Route, string, IconName][] = [
    ['home', t('Citizen', 'नागरिक'), 'person'], ['assisted', t('Seva Kendra', 'सेवा केंद्र'), 'kendra'], ['office', t('Tehsil office', 'तहसील कार्यालय') + (waiting ? ` (${waiting})` : ''), 'office'],
    ['console', t('Revenue review team', 'महसूल तपासणी पथक'), 'review'], ['together', t('Citizen and office, side by side', 'नागरिक आणि कार्यालय, शेजारी शेजारी'), 'split'],
  ]
  const now = roles.find(([r]) => r === s.route) ?? roles[0]
  return (
    <details className="display role" ref={box}>
      <summary id="role"><span className="long">{t('Viewing as', 'पाहत आहात')}: </span><b>{now[1]}</b></summary>
      <div>{roles.map(([r, label, icon]) => <button type="button" key={r} data-section={r} className={r === 'together' ? 'duo' : undefined} aria-current={r === now[0] ? 'true' : undefined} onClick={() => { if (box.current) box.current.open = false; go(r === 'home' ? { t: 'citizen' } : { t: 'go', route: r }) }}><Icon name={icon} />{label}</button>)}</div>
    </details>
  )
}

/** The Aaple Sarkar portal with Sudhaar built into an application that was sent back. */
export function Portal() {
  const { s } = useStore(), t = useT()
  const [look, setLook] = useState<Look>({ size: 1, strong: false })
  const main = useRef<HTMLElement>(null), first = useRef(true), staff = STAFF.includes(s.route)
  useEffect(() => { if (first.current) { first.current = false; return } main.current?.focus({ preventScroll: true }) }, [s.route, s.scenario])
  // Each page names itself in the tab, in history and to a screen reader.
  useEffect(() => {
    const page = s.route === 'home' ? '' : main.current?.querySelector('h1')?.textContent, ref = STAFF.includes(s.route) || !s.scenario || ![...FILE, 'slip'].includes(s.route) ? '' : ` ${s.cases[s.scenario]?.ref ?? ''}`
    document.title = (page ? `${page}${ref} | ` : '') + t('Aaple Sarkar with Sudhaar (proposal)', 'आपले सरकार आणि सुधार (प्रस्ताव)')
  }, [s.route, s.scenario, s.service, s.lang])
  useKeepFocus()
  const wide = s.route === 'office' || s.route === 'console' || s.route === 'together'
  return (
    <div className={`app portal ${look.strong ? 'strong-contrast' : ''}`} style={{ zoom: look.size }}>
      <a className="skip" href="#main" onClick={e => { e.preventDefault(); main.current?.focus() }}>{t('Skip to content', 'मजकुराकडे जा')}</a>
      <NoticeLine />
      <div className="sections" role="region" aria-label={t('View and display', 'दृश्य आणि प्रदर्शन')}><div className={`wrap ${wide ? 'wide' : ''}`}><Role /><Display look={look} set={setLook} /></div></div>
      <main id="main" ref={main} tabIndex={-1} key={staff ? s.route : 'citizen'}>
        {!staff ? <Citizen /> : s.route === 'together' ? <Together phone={<Citizen />} /> : (
          <>
            <Masthead wide={wide} />
            {s.route === 'console' && s.lang === 'mr' && <p className="wrap staff-note">हा कर्मचारी विभाग सध्या फक्त इंग्रजीत आहे.</p>}
            {s.route === 'assisted' ? <Assisted /> : s.route === 'office' ? <Office /> : <Console />}
          </>
        )}
      </main>
      {!staff && <SiteMap />}
      {s.route !== 'together' && <Footer wide={wide} />}
    </div>
  )
}
