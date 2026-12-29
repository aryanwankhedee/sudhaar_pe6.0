import { useEffect, useRef, useState } from 'react'
import { useStore, useT, withOffice, type Route } from './store'
import { PORTAL } from './service'
import { isExample } from './engine/cases'
import type { CaseId } from './engine/types'
import { LangSwitch, PortalName, useVoice } from './ui'
import { Add, Ask, Correct, Home, MyApplication, Slip } from './screens/Applicant'
import { Assisted } from './screens/Assisted'
import { Console } from './screens/Console'
import { Help } from './screens/Help'
import { How } from './screens/How'
import { Office } from './screens/Office'
import { Together } from './screens/Together'

const CASE = { application: MyApplication, ask: Ask, correct: Correct, slip: SlipPage }
function SlipPage({ id }: { id: CaseId }) {
  const { do: go } = useStore()
  return <div className="wrap page-body"><Slip id={id} back={() => go({ t: 'go', route: 'application' })} /></div>
}
const onCase = (r: Route): r is keyof typeof CASE => r in CASE
const APPLICANT: Route[] = ['home', 'add', 'help', 'how', 'application', 'ask', 'correct', 'slip']

/** Everything an applicant can open. Used as the main site and as the phone in the side-by-side view. */
export function Applicant() {
  const { s, do: go } = useStore(), t = useT()
  const id = s.scenario && s.cases[s.scenario] ? s.scenario : null
  const Case = onCase(s.route) && id ? CASE[s.route] : undefined
  const nav: [Route, string][] = [['home', t('My applications', 'माझे अर्ज')], ['help', t('Help and your rights', 'मदत आणि तुमचे हक्क')]]
  return (
    <>
      <header className="top">
        <div className="wrap">
          <button type="button" className="brand" onClick={() => go({ t: 'go', route: 'home' })}><PortalName /></button>
          <nav aria-label={t('Main', 'मुख्य')}>{nav.map(([r, label]) => <button type="button" key={r} data-nav={r} aria-current={s.route === r || (r === 'home' && s.route !== 'how' && s.route !== 'help') ? 'page' : undefined} onClick={() => go({ t: 'go', route: r })}>{label}</button>)}</nav>
          <LangSwitch value={s.lang} onChange={lang => go({ t: 'lang', lang })} label={t('Language', 'भाषा')} />
        </div>
      </header>
      <div key={s.route + s.scenario} className="arrive">
        {Case && id ? <Case id={id} /> : s.route === 'help' ? <Help /> : s.route === 'how' ? <How /> : s.route === 'add' ? <Add /> : <Home />}
      </div>
    </>
  )
}

export interface Look { size: 1 | 1.15 | 1.3; strong: boolean }
/** Text size, contrast and whether this device can read aloud. */
export function Display({ look, set }: { look: Look; set: (l: Look) => void }) {
  const { s } = useStore(), t = useT(), voice = useVoice(s.lang), box = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const away = (e: Event) => { if (box.current?.open && (!(e.target instanceof Node && box.current.contains(e.target)) || (e instanceof KeyboardEvent && e.key === 'Escape'))) box.current.open = false }
    document.addEventListener('click', away); document.addEventListener('keydown', away)
    return () => { document.removeEventListener('click', away); document.removeEventListener('keydown', away) }
  }, [])
  const sizes: [Look['size'], string][] = [[1, t('Normal', 'सामान्य')], [1.15, t('Large', 'मोठा')], [1.3, t('Largest', 'सर्वात मोठा')]]
  return (
    <details className="display" ref={box}>
      <summary id="display">{t('Text size', 'अक्षरांचा आकार')}</summary>
      <div>
        <fieldset><legend>{t('Text size', 'अक्षरांचा आकार')}</legend>{sizes.map(([v, l]) => <label key={v} className="tick"><input type="radio" name="size" id={`size-${v * 100}`} checked={look.size === v} onChange={() => set({ ...look, size: v })} />{l}</label>)}</fieldset>
        <label className="tick"><input type="checkbox" id="contrast" checked={look.strong} onChange={e => set({ ...look, strong: e.target.checked })} />{t('Stronger contrast', 'अधिक ठळक रंग')}</label>
        <p className="fine">{voice ? t('Press Listen beside a remark to hear it.', 'शेरा ऐकण्यासाठी त्याच्याशेजारील ‘ऐका’ दाबा.') : t('To hear remarks read aloud, add an English voice in this device’s language settings.', 'शेरा मोठ्याने ऐकण्यासाठी या उपकरणाच्या भाषा सेटिंगमध्ये मराठी आवाज जोडा.')}</p>
      </div>
    </details>
  )
}

export function useKeepFocus() {
  const { s } = useStore()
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
          if (next) { if (!next.matches('button, textarea')) next.tabIndex = -1; next.focus({ preventScroll: s.route === 'together' }); return }
        }
      })
    }
    document.addEventListener('click', on)
    return () => document.removeEventListener('click', on)
  }, [s.route])
}

/** Always in view: nobody should take this for the official portal. */
export const NoticeLine = () => { const t = useT(); return <aside className="notice-line" aria-label={t('About this page', 'या पानाबद्दल')}><span>{t('A proposal for Aaple Sarkar. Not the official portal.', 'आपले सरकारसाठीचा प्रस्ताव. हे अधिकृत पोर्टल नाही.')}</span></aside> }

export function Footer({ wide }: { wide?: boolean }) {
  const { s, do: go } = useStore(), t = useT(), own = s.incidents.length > 0 || Object.values(s.cases).some(c => !isExample(c.id) || c.stage !== 'returned' || c.timeline.some(e => e.by === 'applicant'))
  return (
      <footer>
        <div className={`wrap ${wide ? 'wide' : ''}`}>
          <p>{t('A team’s proposal for how Sudhaar would work inside Aaple Sarkar. It is not a Government of Maharashtra service and is not connected to the live portal. The department has not issued its correction rules.', 'सुधार आपले सरकारमध्ये कसे काम करेल याचा हा एका गटाचा प्रस्ताव आहे. ही महाराष्ट्र शासनाची सेवा नाही आणि प्रत्यक्ष पोर्टलशी जोडलेली नाही. दुरुस्तीचे नियम विभागाने जारी केलेले नाहीत.')}</p>
          <p>{t('What you enter stays in this browser tab and is cleared when you close it. No application, file or SMS leaves this page.', 'तुम्ही भरलेली माहिती फक्त या ब्राउझर टॅबमध्ये राहते आणि टॅब बंद केल्यावर पुसली जाते. इथून कोणताही अर्ज, फाइल किंवा SMS बाहेर जात नाही.')}</p>
          <div className="foot-links">
            <a href={PORTAL} target="_blank" rel="noreferrer">{t('Go to the official portal', 'अधिकृत पोर्टलवर जा')}</a>
            <button type="button" id="examples" onClick={() => go({ t: 'examples', on: !s.examples })}>{s.examples ? t('Remove the examples', 'नमुना अर्ज काढा') : t('Show examples', 'नमुना अर्ज दाखवा')}</button>
            {own && <button type="button" id="reset" onClick={() => { go({ t: 'reset' }); window.scrollTo(0, 0) }}>{t('Clear and start over', 'सर्व पुसून पुन्हा सुरू करा')}</button>}
          </div>
        </div>
      </footer>
  )
}

export default function App() {
  const { s, do: go } = useStore(), t = useT()
  const [look, setLook] = useState<Look>({ size: 1, strong: false })
  const main = useRef<HTMLElement>(null), first = useRef(true)
  useEffect(() => { if (first.current) { first.current = false; return } main.current?.focus({ preventScroll: true }) }, [s.route])

  useKeepFocus()

  const waiting = Object.values(s.cases).filter(withOffice).length, n = waiting ? ` (${waiting})` : ''
  const applicant = APPLICANT.includes(s.route)
  // The short label is used on phones, so every section stays on one line.
  const sections: [Route, boolean, string, string][] = [
    ['home', applicant, t('Applicant', 'अर्जदार'), t('Applicant', 'अर्जदार')],
    ['assisted', s.route === 'assisted', t('Seva Kendra', 'सेवा केंद्र'), t('Kendra', 'केंद्र')],
    ['office', s.route === 'office', t('Tehsil office', 'तहसील कार्यालय') + n, t('Office', 'कार्यालय')],
    ['console', s.route === 'console', t('Revenue review team', 'महसूल तपासणी पथक'), t('Review', 'तपासणी')],
    ['together', s.route === 'together', t('Side by side', 'शेजारी शेजारी'), ''],
  ]
  return (
    <div className={`app ${look.strong ? 'strong-contrast' : ''}`} style={{ zoom: look.size }}>
      <a className="skip" href="#main" onClick={e => { e.preventDefault(); main.current?.focus() }}>{t('Skip to content', 'मजकुराकडे जा')}</a>
      <NoticeLine />
      <nav className="sections" aria-label={t('Sections', 'विभाग')}>
        <div className={`wrap ${applicant || s.route === 'assisted' ? '' : 'wide'}`}>
          {sections.map(([r, on, l, short]) => <button type="button" key={r} data-section={r} className={short ? undefined : 'duo'} aria-label={l} aria-current={on ? 'true' : undefined} onClick={() => go({ t: 'go', route: r })}><span className="long">{l}</span><span className="short">{short}</span></button>)}
          <Display look={look} set={setLook} />
        </div>
      </nav>
      <main id="main" ref={main} tabIndex={-1} key={applicant ? 'applicant' : s.route}>
        {applicant ? <Applicant /> : s.route === 'together' ? <Together phone={<Applicant />} /> : (
          <>
            <header className="top slim"><div className={`wrap ${s.route === 'assisted' ? '' : 'wide'}`}><button type="button" className="brand" onClick={() => go({ t: 'go', route: 'home' })}><PortalName /></button><LangSwitch value={s.lang} onChange={lang => go({ t: 'lang', lang })} label={t('Language', 'भाषा')} /></div></header>
            {s.route === 'console' && s.lang === 'mr' && <p className="wrap staff-note">हा कर्मचारी विभाग सध्या फक्त इंग्रजीत आहे.</p>}
            {s.route === 'assisted' ? <Assisted /> : s.route === 'office' ? <Office /> : <Console />}
          </>
        )}
      </main>
      {s.route !== 'together' && <Footer wide={!applicant && s.route !== 'assisted'} />}
    </div>
  )
}
