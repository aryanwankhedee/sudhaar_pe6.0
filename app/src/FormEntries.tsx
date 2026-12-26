import { useStore, useT } from './store'
import type { Field, Form } from './engine/types'
import { FIELDS } from './engine/cases'
import { inLang } from './formValues'
import { Listen, usePart } from './ui'

/** The entries on the form, with a way to hear them. People who had help filling it in can check what was entered. */
export function FormEntries({ form, docs }: { form: Form; /** Lists the documents too. */ docs?: boolean }) {
  const { s } = useStore(), t = useT(), part = usePart()
  const rows: [string, string][] = [
    [t('Name', 'नाव'), form.name], [t('Village or town', 'गाव किंवा शहर'), part(form.place)],
    [t('Family income in a year', 'कुटुंबाचे वार्षिक उत्पन्न'), `₹${form.income}`], [t('Year', 'वर्ष'), form.year], [t('Income from', 'उत्पन्नाचा स्रोत'), part(inLang(form.source, s.lang))],
    ...(docs ? Object.entries(form.docs).map(([f, v]): [string, string] => [FIELDS[f as Field][s.lang], part(inLang(v, s.lang))]) : []),
  ]
  return (
    <section className="entries">
      <h2>{t('Details in the form', 'अर्जातील माहिती')} <Listen text={rows.map(r => r.join(': ')).join('. ')} lang={s.lang} /></h2>
      <dl className="facts">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </section>
  )
}
