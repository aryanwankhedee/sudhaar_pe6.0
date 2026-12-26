import { useEffect, useRef, useState } from 'react'
import { useStore, useT, type Route, type Scenario } from './store'
import { Icon, LangSwitch, type IconName } from './ui'
import { Ask, Correct, Home, MyApplication } from './screens/Applicant'
import { Assisted } from './screens/Assisted'
import { Console } from './screens/Console'

const SCREENS: Record<Route, () => React.JSX.Element> = { home: Home, application: MyApplication, ask: Ask, correct: Correct, assisted: Assisted, console: Console }

export default function App() {
  const { s, do: go } = useStore(), t = useT()
  const Screen = SCREENS[s.route]
  const [tray, setTray] = useState(false)
  const main = useRef<HTMLElement>(null), first = useRef(true)
  useEffect(() => { if (first.current) { first.current = false; return } main.current?.focus({ preventScroll: true }) }, [s.route])

  // Keeps keyboard and screen-reader users at the new content when the button they pressed disappears.
  // It looks outwards from that button, so the result nearest to it wins.
  useEffect(() => {
    const on = (e: MouseEvent) => {
      const pressed = (e.target as Element).closest?.('main button')
      if (!pressed) return
      const around: Element[] = []
      for (let x = pressed.parentElement; x; x = x.parentElement) around.push(x)
      setTimeout(() => {
        if (pressed.isConnected || document.activeElement !== document.body) return
        for (const x of around) {
          const next = x.isConnected && x.id !== 'root' && (x.querySelector<HTMLElement>('.confirm, .report, .receipt') ?? x.querySelector<HTMLElement>('.withheld, .versus, .decision, .notice, li.now button, h2, textarea'))
          if (next) { if (!next.matches('button, textarea')) next.tabIndex = -1; next.focus(); return }
        }
      })
    }
    document.addEventListener('click', on)
    return () => document.removeEventListener('click', on)
  }, [])
  const citizen: [Route, string, string, IconName][] = [
    ['home', t('Home', 'मुख्यपृष्ठ'), t('Home', 'मुख्य'), 'home'], ['application', t('My application', 'माझा अर्ज'), t('Application', 'अर्ज'), 'file'],
    ['ask', t('Ask the officer', 'अधिकाऱ्याला विचारा'), t('Ask', 'विचारा'), 'ask'], ['assisted', t('Assisted access', 'सेवा केंद्रातून मदत'), t('Assisted', 'मदत'), 'people'],
  ]
  const staff: [Route, string][] = [['console', t('Review console', 'तपासणी कक्ष')]]
  const scenarios: [Scenario, string][] = [
    ['unclear', t('1. Unclear remark', '1. अस्पष्ट शेरा')], ['code', t('2. Known code', '2. ठरलेला कोड')], ['clear', t('3. Clear remark', '3. स्पष्ट शेरा')],
    ['expired', t('4. Unverified rule', '4. खात्री न झालेला नियम')], ['seeded', t('5. Wrong suggestion', '5. चुकीची सूचना')],
  ]
  const staffView = s.route === 'console'
  return (
    <>
      <a className="skip" href="#main" onClick={e => { e.preventDefault(); main.current?.focus() }}>{t('Skip to content', 'मजकुराकडे जा')}</a>
      <div className="utility">
        <div className="wrap"><b>{t('Prototype', 'नमुना')}</b> {t('Sample data. Not an official government service.', 'नमुना माहिती. ही अधिकृत सरकारी सेवा नाही.')}</div>
      </div>
      <header className="top">
        <div className="wrap">
          <button type="button" className="brand" onClick={() => go({ t: 'go', route: 'home' })}>Sudhaar <span lang="mr">सुधार</span></button>
          <p className="tagline"><b>{t('Returned application?', 'अर्ज परत आला?')}</b> {t('Know what to correct', 'काय दुरुस्त करायचे ते जाणून घ्या')}</p>
          <LangSwitch value={s.lang} onChange={lang => go({ t: 'lang', lang })} label={t('Language', 'भाषा')} />
        </div>
        <nav className="main-nav" aria-label={t('Main', 'मुख्य')}>
          <div className="wrap">
            {citizen.map(([r, l, , icon]) => <button type="button" key={r} aria-current={s.route === r || (r === 'application' && s.route === 'correct') ? 'page' : undefined} onClick={() => go({ t: 'go', route: r })}><Icon n={icon} />{l}</button>)}
            {staff.map(([r, l]) => <button type="button" key={r} className="staff" aria-current={s.route === r ? 'page' : undefined} onClick={() => go({ t: 'go', route: r })}><Icon n="shield" />{l}</button>)}
          </div>
        </nav>
      </header>
      <main id="main" ref={main} tabIndex={-1} key={s.route}>
        {staffView && s.lang === 'mr' && <p className="wrap staff-note">हा कर्मचारी विभाग सध्या फक्त इंग्रजीत आहे.</p>}
        <Screen />
      </main>
      <aside className="preview" aria-label={t('Preview controls', 'नमुना नियंत्रणे')}>
        <div id="preview-panel" hidden={!tray}>
          <label htmlFor="scenario">{t('Sample application', 'नमुना अर्ज')}</label>
          <select id="scenario" value={s.scenario} onChange={e => go({ t: 'scenario', id: e.target.value as Scenario })}>{scenarios.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <div id="preview-more" />
          <button type="button" id="reset" onClick={() => { go({ t: 'reset' }); window.scrollTo(0, 0) }}>{t('Start again', 'पुन्हा सुरू करा')}</button>
        </div>
        <div className="tray"><div id="preview-now" /><button type="button" id="preview-toggle" aria-expanded={tray} aria-controls="preview-panel" onClick={() => setTray(!tray)}>{t('Preview', 'नमुना')}</button></div>
      </aside>
      <footer>
        <div className="wrap">
          <p><b>{t('Sudhaar', 'सुधार')}</b> · {t('Help with income certificate applications returned for correction', 'दुरुस्तीसाठी परत आलेल्या उत्पन्न प्रमाणपत्र अर्जांसाठी मदत')}</p>
          <p>{t('This is a prototype. Applications, rules, replies and AI answers are samples, and it is not yet connected to Aaple Sarkar.', 'हा नमुना आहे. अर्ज, नियम, उत्तरे आणि AI ची उत्तरे नमुन्यासाठी आहेत. तो अजून आपले सरकार पोर्टलशी जोडलेला नाही.')}</p>
          <div>{staff.map(([r, l]) => <button type="button" key={r} onClick={() => go({ t: 'go', route: r })}>{l}</button>)}</div>
        </div>
      </footer>
      <nav className="tab-bar" aria-label={t('Main', 'मुख्य')}>
        {citizen.map(([r, , short, icon]) => <button type="button" key={r} aria-current={s.route === r || (r === 'application' && s.route === 'correct') ? 'page' : undefined} onClick={() => go({ t: 'go', route: r })}><Icon n={icon} /><span>{short}</span></button>)}
        <button type="button" aria-current={staffView ? 'page' : undefined} onClick={() => go({ t: 'go', route: 'console' })}><Icon n="shield" /><span>{t('Staff', 'कर्मचारी')}</span></button>
      </nav>
    </>
  )
}
