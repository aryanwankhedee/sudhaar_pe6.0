import { Icon } from './Icon'
import { useState } from 'react'
import { useStore, useT } from '../store'
import type { Field, Form, L } from '../engine/types'
import { FIELDS } from '../engine/cases'
import { CHECKLIST } from '../service'
import { Btn } from '../ui'
import { sending } from './Submitted'
import { INCOME_PAPERS, SIGNED, SOURCES_OF_INCOME, inLang } from '../formValues'
import { MADE_UP } from './facts'

const EMPTY: Form = { name: '', place: '', income: '', year: '2025-26', source: '', docs: {} }
const PAPERS: [Field, L[]][] = [['identity_proof', CHECKLIST.identity_proof!.items], ['address_proof', CHECKLIST.address_proof!.items], ['income_proof', INCOME_PAPERS]]

/** A short version of the income certificate form. It never asks for an Aadhaar, phone or bank number. */
export function Apply() {
  const { s, do: go } = useStore(), t = useT(), [f, setF] = useState<Form>(EMPTY), [sure, setSure] = useState(false), [tried, setTried] = useState(false)
  const set = (p: Partial<Form>) => setF({ ...f, ...p })
  const missing = (v?: string) => tried && !v?.trim(), said = (id: string, v: string | undefined, text: string) => missing(v) && <p className="error" id={`${id}-no`}>{text}</p>
  const ready = [f.name, f.place, f.income, f.source, ...PAPERS.map(([k]) => f.docs[k])].every(v => v?.trim()) && sure
  const send = () => { if (ready) go({ t: 'apply', form: { ...f, docs: { ...f.docs, self_declaration: SIGNED[s.lang] } } }); else { setTried(true); requestAnimationFrame(() => document.querySelector<HTMLElement>('.apply [aria-invalid=true]')?.focus()) } }
  const line = (id: keyof Omit<Form, 'docs'>, label: string, ask: string, more?: object) => (
    <div><label htmlFor={`f-${id}`}>{label}</label><input id={`f-${id}`} value={f[id]} maxLength={80} autoComplete="off" aria-invalid={missing(f[id])} aria-describedby={missing(f[id]) ? `f-${id}-no` : undefined} onChange={e => set({ [id]: e.target.value })} {...more} />{said(`f-${id}`, f[id], ask)}</div>
  )
  const pick = (id: string, label: string, value: string, items: L[], write: (v: string) => void) => (
    <div key={id}><label htmlFor={`f-${id}`}>{label}</label><select id={`f-${id}`} value={inLang(value, s.lang)} aria-invalid={missing(value)} aria-describedby={missing(value) ? `f-${id}-no` : undefined} onChange={e => write(e.target.value)}>
      <option value="">{t('Choose', 'निवडा')}</option>{items.map(i => i[s.lang]).map(i => <option key={i}>{i}</option>)}
    </select>{said(`f-${id}`, value, t('Choose one.', 'एक निवडा.'))}</div>
  )
  return (
    <>
      <div className="band"><div className="wrap">
        <h1>{t('Apply for an income certificate', 'उत्पन्न प्रमाणपत्रासाठी अर्ज')}</h1>
      </div></div>
      <form className="wrap page-body apply" {...sending(send)}>
        <div className="made-up"><p>{t('Please don’t enter a real person’s details here.', 'कृपया इथे खऱ्या व्यक्तीची माहिती भरू नका.')}</p><Btn icon="fill" kind="plain" id="fill" onClick={() => { setF(MADE_UP[s.lang]); setTried(false) }}>{t('Fill with made-up details', 'काल्पनिक माहिती भरा')}</Btn></div>
        <fieldset><legend>{t('Applicant', 'अर्जदार')}</legend>{line('name', t('Name', 'नाव'), t('Enter the name.', 'नाव लिहा.'))}{line('place', t('Village or town', 'गाव किंवा शहर'), t('Enter the village or town.', 'गाव किंवा शहर लिहा.'))}</fieldset>
        <fieldset><legend>{t('Income', 'उत्पन्न')}</legend>{line('income', t('Family income in a year (₹)', 'कुटुंबाचे वार्षिक उत्पन्न (₹)'), t('Enter the income in rupees.', 'उत्पन्न रुपयांत लिहा.'), { inputMode: 'numeric' })}{pick('source', t('Income from', 'उत्पन्नाचा स्रोत'), f.source, SOURCES_OF_INCOME, source => set({ source }))}</fieldset>
        <fieldset><legend>{t('Documents', 'कागदपत्रे')}</legend>{PAPERS.map(([k, items]) => pick(k, FIELDS[k][s.lang], f.docs[k] ?? '', items, v => set({ docs: { ...f.docs, [k]: v } })))}</fieldset>
        <label className={`tick ${tried && !sure ? 'bad' : ''}`}><input type="checkbox" id="f-sure" checked={sure} aria-invalid={tried && !sure} aria-describedby={tried && !sure ? 'f-sure-no' : undefined} onChange={e => setSure(e.target.checked)} />{t('I declare that these details are true.', 'ही माहिती खरी असल्याचे मी घोषित करतो/करते.')}</label>
        {tried && !sure && <p className="error" id="f-sure-no">{t('Tick this to go on.', 'पुढे जाण्यासाठी यावर खूण करा.')}</p>}
        <div className="actions"><button type="submit" className="btn primary" id="apply-send"><Icon name="send" /><span>{t('Submit application', 'अर्ज सादर करा')}</span></button><span className="fine">{t('Fee ₹20. No payment is taken here.', 'शुल्क ₹20. इथे पैसे घेतले जात नाहीत.')}</span></div>
      </form>
    </>
  )
}
