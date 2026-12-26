import { useState } from 'react'
import { PaneStore, SMS_TEXT, useStore, useT } from '../store'
import { isTest } from '../engine/cases'
import { LangSwitch } from '../ui'
import { Applicant } from '../App'
import { Office } from './Office'
import { Console } from './Console'

/** The applicant's phone and the staff screen next to each other. Both use the same applications, so each sees what the other does. */
export function Together() {
  const { s, do: go } = useStore(), t = useT()
  const [side, setSide] = useState<'office' | 'console'>('office')
  return (
    <div className="together">
      <section className="handset" aria-label={t('Applicant’s phone', 'अर्जदाराचा फोन')}>
        <h1 className="hide">{t('Side by side', 'शेजारी शेजारी')}</h1>
        <p className="label">{t('Applicant', 'अर्जदार')}</p>
        <div className="phone-body"><PaneStore pane="phone"><Message /><Applicant /></PaneStore></div>
      </section>
      <section className="monitor" aria-label={t('Staff screen', 'कर्मचाऱ्यांची स्क्रीन')}>
        <div className="label">
          <div className="switch" role="group" aria-label={t('Staff screen', 'कर्मचाऱ्यांची स्क्रीन')}>
            <button type="button" id="side-office" aria-pressed={side === 'office'} onClick={() => setSide('office')}>{t('Tehsil office', 'तहसील कार्यालय')}</button>
            <button type="button" id="side-console" aria-pressed={side === 'console'} onClick={() => setSide('console')}>{t('Review team', 'तपासणी पथक')}</button>
          </div>
          <LangSwitch value={s.panes.staff.lang} onChange={lang => go({ t: 'pane', pane: 'staff', a: { t: 'lang', lang } })} label={t('Language of the staff screen', 'कर्मचाऱ्यांच्या स्क्रीनची भाषा')} />
        </div>
        <div className="monitor-body"><PaneStore pane="staff">{side === 'office' ? <Office /> : <Console />}</PaneStore></div>
      </section>
    </div>
  )
}

/** The SMS an applicant asked for, as it would drop in at the top of the phone. */
function Message() {
  const { s, do: go } = useStore(), t = useT()
  const [read, setRead] = useState<string[]>([])
  const c = Object.values(s.cases).find(x => !isTest(x.id) && x.via === 'online' && x.sms && x.stage === 'replied' && !read.includes(x.id + x.reply?.at + x.earlier.length))
  if (!c) return null
  return <button type="button" className="text-message" onClick={() => { setRead([...read, c.id + c.reply?.at + c.earlier.length]); go({ t: 'scenario', id: c.id }) }}><small>{t('New message', 'नवीन संदेश')}</small>{SMS_TEXT[s.lang]}</button>
}
