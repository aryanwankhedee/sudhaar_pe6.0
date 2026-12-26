import { useEffect, useRef } from 'react'
import { useStore, useT, withOffice, type Route } from './store'
import { LangSwitch } from './ui'
import { Ask, Correct, Home, MyApplication } from './screens/Applicant'
import { Assisted } from './screens/Assisted'
import { Console } from './screens/Console'
import { Help } from './screens/Help'
import { Office } from './screens/Office'

const SCREENS: Record<Exclude<Route, 'application' | 'ask' | 'correct'>, () => React.JSX.Element> = { home: Home, help: Help, assisted: Assisted, office: Office, console: Console }
const CASE = { application: MyApplication, ask: Ask, correct: Correct }

export default function App() {
  const { s, do: go } = useStore(), t = useT()
  const id = s.scenario && s.cases[s.scenario] ? s.scenario : null
  const onCase = s.route === 'application' || s.route === 'ask' || s.route === 'correct'
  const Case = onCase ? CASE[s.route as keyof typeof CASE] : undefined
  const Screen = SCREENS[(onCase ? 'home' : s.route) as keyof typeof SCREENS]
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
  // The short label is used on phones, so every section stays on one line.
  const waiting = Object.values(s.cases).filter(withOffice).length
  const applicant = onCase || s.route === 'home' || s.route === 'help'
  const sections: [Route, boolean, string, string][] = [
    ['home', applicant, t('Applicant', 'अर्जदार'), t('Applicant', 'अर्जदार')],
    ['assisted', s.route === 'assisted', t('Seva Kendra', 'सेवा केंद्र'), t('Kendra', 'केंद्र')],
    ['office', s.route === 'office', t('Tehsil office', 'तहसील कार्यालय') + (waiting ? ` (${waiting})` : ''), t('Office', 'कार्यालय') + (waiting ? ` (${waiting})` : '')],
    ['console', s.route === 'console', t('Review team', 'तपासणी पथक'), t('Review', 'तपासणी')],
  ]
  return (
    <>
      <a className="skip" href="#main" onClick={e => { e.preventDefault(); main.current?.focus() }}>{t('Skip to content', 'मजकुराकडे जा')}</a>
      <nav className="sections" aria-label={t('Sections', 'विभाग')}>
        <div className="wrap">
          {sections.map(([r, on, l, short]) => <button type="button" key={r} data-section={r} aria-label={l} aria-current={on ? 'true' : undefined} onClick={() => go({ t: 'go', route: r })}><span className="long">{l}</span><span className="short">{short}</span></button>)}
        </div>
      </nav>
      <header className="top">
        <div className="wrap">
          <button type="button" className="brand" onClick={() => go({ t: 'go', route: 'home' })}><span lang="mr">सुधार</span> Sudhaar</button>
          <nav aria-label={t('Main', 'मुख्य')}>
            {applicant && <>
              <button type="button" aria-current={s.route !== 'help' ? 'page' : undefined} onClick={() => go({ t: 'go', route: 'home' })}>{t('Applications', 'अर्ज')}</button>
              <button type="button" aria-current={s.route === 'help' ? 'page' : undefined} onClick={() => go({ t: 'go', route: 'help' })}><span className="long">{t('Help and your rights', 'मदत आणि तुमचे हक्क')}</span><span className="short">{t('Help', 'मदत')}</span></button>
            </>}
          </nav>
          <LangSwitch value={s.lang} onChange={lang => go({ t: 'lang', lang })} label={t('Language', 'भाषा')} />
        </div>
      </header>
      <main id="main" ref={main} tabIndex={-1} key={s.route}>
        {s.route === 'console' && s.lang === 'mr' && <p className="wrap staff-note">हा कर्मचारी विभाग सध्या फक्त इंग्रजीत आहे.</p>}
        {Case && id ? <Case id={id} /> : <Screen />}
      </main>
      <footer>
        <div className="wrap">
          <p>{t('Sudhaar is an independent proposal. It is not a Government of Maharashtra service and is not connected to Aaple Sarkar. The department has not issued its correction rules.', 'सुधार हा एक स्वतंत्र प्रस्ताव आहे. ही महाराष्ट्र शासनाची सेवा नाही आणि आपले सरकार पोर्टलशी जोडलेली नाही. दुरुस्तीचे नियम विभागाने जारी केलेले नाहीत.')}</p>
          <p>{t('What you enter stays in this browser tab and is cleared when you close it. No application, file or SMS leaves this page.', 'तुम्ही भरलेली माहिती फक्त या ब्राउझर टॅबमध्ये राहते आणि टॅब बंद केल्यावर पुसली जाते. इथून कोणताही अर्ज, फाइल किंवा SMS बाहेर जात नाही.')}</p>
          <div className="foot-links">
            {!s.examples && <button type="button" id="load-examples" onClick={() => { go({ t: 'examples' }); go({ t: 'go', route: 'home' }) }}>{t('Load example applications', 'नमुना अर्ज दाखवा')}</button>}
            {Object.keys(s.cases).length > 0 && <button type="button" id="reset" onClick={() => { go({ t: 'reset' }); window.scrollTo(0, 0) }}>{t('Clear everything', 'सर्व माहिती पुसा')}</button>}
          </div>
        </div>
      </footer>
    </>
  )
}
