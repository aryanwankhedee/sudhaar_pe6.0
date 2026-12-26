import { useEffect, useRef, useState } from 'react'
import { useStore, useT, type Route, type Scenario } from './store'
import { LangSwitch } from './ui'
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
  // The short label is used on phones, so the whole menu stays on one line.
  const menu: [Route, string, string][] = [
    ['home', t('Home', 'मुख्यपृष्ठ'), t('Home', 'मुख्य')], ['application', t('My application', 'माझा अर्ज'), t('Application', 'अर्ज')],
    ['ask', t('Ask the officer', 'अधिकाऱ्याला विचारा'), t('Ask', 'विचारा')], ['assisted', t('Assisted access', 'सेवा केंद्रातून मदत'), t('Assisted', 'मदत')],
  ]
  const scenarios: [Scenario, string][] = [
    ['unclear', t('1. Unclear remark', '1. अस्पष्ट शेरा')], ['code', t('2. Known code', '2. ठरलेला कोड')], ['clear', t('3. Clear remark', '3. स्पष्ट शेरा')],
    ['expired', t('4. Unverified rule', '4. खात्री न झालेला नियम')], ['seeded', t('5. Wrong suggestion', '5. चुकीची सूचना')],
  ]
  const staffView = s.route === 'console'
  return (
    <>
      <a className="skip" href="#main" onClick={e => { e.preventDefault(); main.current?.focus() }}>{t('Skip to content', 'मजकुराकडे जा')}</a>
      <p className="utility"><span className="wrap">{t('Prototype with sample data. Not an official government service.', 'नमुना माहिती असलेला प्रोटोटाइप. ही अधिकृत सरकारी सेवा नाही.')}</span></p>
      <header className="top">
        <div className="wrap">
          <button type="button" className="brand" onClick={() => go({ t: 'go', route: 'home' })}><span lang="mr">सुधार</span> Sudhaar</button>
          <nav aria-label={t('Main', 'मुख्य')}>
            {menu.map(([r, l, short]) => <button type="button" key={r} aria-label={l} aria-current={s.route === r || (r === 'application' && s.route === 'correct') ? 'page' : undefined} onClick={() => go({ t: 'go', route: r })}><span className="long">{l}</span><span className="short">{short}</span></button>)}
          </nav>
          <LangSwitch value={s.lang} onChange={lang => go({ t: 'lang', lang })} label={t('Language', 'भाषा')} />
        </div>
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
          <button type="button" id="open-console" onClick={() => go({ t: 'go', route: 'console' })}>{t('Open the staff console', 'कर्मचारी कक्ष उघडा')}</button>
          <button type="button" id="reset" onClick={() => { go({ t: 'reset' }); window.scrollTo(0, 0) }}>{t('Start again', 'पुन्हा सुरू करा')}</button>
        </div>
        <div className="tray"><div id="preview-now" /><button type="button" id="preview-toggle" aria-expanded={tray} aria-controls="preview-panel" onClick={() => setTray(!tray)}>{t('Preview', 'नमुना')}</button></div>
      </aside>
      <footer>
        <div className="wrap">
          <p>{t('Applications, rules, replies and AI answers shown here are samples. Not connected to Aaple Sarkar.', 'इथे दाखवलेले अर्ज, नियम, उत्तरे आणि AI ची उत्तरे नमुन्यासाठी आहेत. हे आपले सरकार पोर्टलशी जोडलेले नाही.')}</p>
          <button type="button" onClick={() => go({ t: 'go', route: 'console' })}>{t('Staff review console', 'कर्मचारी तपासणी कक्ष')}</button>
        </div>
      </footer>
    </>
  )
}
