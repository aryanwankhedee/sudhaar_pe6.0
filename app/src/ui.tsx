import { Icon, type IconName } from './portal/Icon'
import { SudhaarLogo } from './logo'
import { useEffect, useState, type ReactNode } from 'react'
import type { Application, CaseId, Check, Field, L, Lang, OfficerText, Outcome, Rule } from './engine/types'
import { PROBLEMS } from './reader/problems'
import { redact } from './engine/assist'
import { ALL_DESKS, NOTIFIED_DAYS, daysBetween, deskName, directOf } from './engine/cases'
import { TODAY } from './engine/rules'
import { CHECKLIST, INCOME_NOTE } from './service'
import { langOf, part, read, type Reading } from './translate'
import { CHECK_NAMES, useStore, useT } from './store'

export const Btn = (p: { children: ReactNode; onClick: () => void; kind?: 'primary' | 'plain' | 'danger' | 'link'; disabled?: boolean; id?: string; icon?: IconName }) => (
  <button type="button" id={p.id} className={`btn ${p.kind ?? 'primary'}`} onClick={p.onClick} disabled={p.disabled}>
    {p.icon && <Icon name={p.icon} />}<span>{p.children}</span>
  </button>
)

export const Tag = ({ tone = 'navy', children }: { tone?: 'navy' | 'amber' | 'green' | 'rose' | 'grey'; children: ReactNode }) => (
  <span className={`tag ${tone}`}>{children}</span>
)

export const Notice = ({ tone, title, children }: { tone: 'rose' | 'green' | 'amber' | 'navy'; title: ReactNode; children?: ReactNode }) => (
  <div className={`notice ${tone}`} role="status"><strong>{title}</strong>{children}</div>
)

/** Reads a text aloud with a voice that is already on this device. Voices that work over the internet are left out. */
export function useVoice(lang: Lang) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  useEffect(() => {
    if (!('speechSynthesis' in window)) return
    const read = () => setVoices(speechSynthesis.getVoices().filter(v => v.localService))
    read(); speechSynthesis.addEventListener?.('voiceschanged', read)
    return () => speechSynthesis.removeEventListener?.('voiceschanged', read)
  }, [])
  const find = (code: string) => voices.find(v => v.lang.toLowerCase().startsWith(code))
  return lang === 'mr' ? find('mr') : find('en-in') ?? find('en')
}
export function Listen({ text, lang }: { text: string; lang: Lang }) {
  const t = useT(), voice = useVoice(lang), [on, setOn] = useState(false)
  useEffect(() => () => { if (on) speechSynthesis.cancel() }, [on])
  if (!voice) return null
  const press = () => {
    speechSynthesis.cancel()
    if (on) return setOn(false)
    const u = new SpeechSynthesisUtterance(text)
    u.voice = voice; u.lang = voice.lang; u.rate = 0.9; u.onend = u.onerror = () => setOn(false)
    speechSynthesis.speak(u); setOn(true)
  }
  return <button type="button" className="listen" aria-pressed={on} onClick={press}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7.5v5h3.2L11 16.5v-13L6.2 7.5z" /><path d="M13.5 6.5c2 2 2 5 0 7M15.8 4.2c3.3 3.3 3.3 8.3 0 11.6" className="wave" /></svg>{on ? t('Stop', 'थांबवा') : t('Listen', 'ऐका')}</button>
}

/* ---- Three voices: officer, approved rule, AI. Each has its own label, shape and surface. ---- */

const highlight = (text: string, quotes: string[]) => {
  if (!quotes.length) return text
  const parts: ReactNode[] = []
  let rest = text
  quotes.forEach((q, i) => {
    const at = rest.toLowerCase().indexOf(q.toLowerCase())
    if (at < 0) return
    parts.push(rest.slice(0, at), <mark key={i}>{rest.slice(at, at + q.length)}</mark>)
    rest = rest.slice(at + q.length)
  })
  return [...parts, rest]
}

/* ---- Reading an application in the other language ---- */

/** Switches remarks, questions and replies between English and Marathi. The page's own language does not change. */
export function ReadIn({ of }: { of: string }) {
  const { s, do: go } = useStore(), t = useT(), now = s.readIn ?? langOf(of)
  return (
    <div className="read-in" role="group" aria-label={t('Read this application in', 'हा अर्ज या भाषेत वाचा')}>
      {(['en', 'mr'] as const).map(l => <button type="button" key={l} data-read={l} lang={l} aria-pressed={now === l} onClick={() => go({ t: 'readIn', lang: l })}>{l === 'en' ? 'English' : 'मराठी'}</button>)}
    </div>
  )
}

interface Shown { text: string; lang: Lang; how: Reading['how'] | 'own'; about?: string }
/** What to show for a text in the language chosen for reading. The original comes back when it cannot be put into it. */
export function useRead() {
  const { s } = useStore()
  return (text: string, byHand?: L): Shown => {
    const from = langOf(text), to = s.readIn ?? from
    if (from === to) return { text, lang: from, how: 'own' }
    if (byHand?.[to]) return { text: byHand[to], lang: to, how: 'written' }
    const r = read(text, to)
    return r.how === 'written' || r.how === 'words' ? { text: r.text, lang: to, how: r.how } : { text, lang: from, how: r.how, about: r.text }
  }
}
/** A short value, such as the name of a document. */
export function usePart() {
  const { s } = useStore()
  return (text: string) => s.readIn ? part(text, s.readIn).text : text
}
/** Says where the words on screen come from, and always keeps the original in view. */
export function Origin({ shown, text }: { shown: Shown; text: string }) {
  const t = useT()
  if (shown.how === 'own') return null
  if (shown.how === 'subject') return <p className="origin-line"><span lang={langOf(shown.about!)}>{shown.about}</span> {t('It could not be translated word for word.', 'याचे शब्दशः भाषांतर करता आले नाही.')}</p>
  if (shown.how === 'none') return <p className="origin-line">{t('No translation for these words. This is the original.', 'या शब्दांचे भाषांतर उपलब्ध नाही. हा मूळ मजकूर आहे.')}</p>
  return <p className="origin-line">{shown.how === 'words' ? t('Translated from a word list. Original:', 'शब्दसूचीवरून केलेले भाषांतर. मूळ मजकूर:') : t('Original:', 'मूळ मजकूर:')} <q lang={langOf(text)}>{text}</q></p>
}

export function Officer({ text, kind = 'remark', at, quotes = [], big, toggle = kind === 'remark' || big }: { text: OfficerText; kind?: 'remark' | 'reply'; at?: string; quotes?: string[]; big?: boolean; toggle?: boolean }) {
  const t = useT(), { s } = useStore(), shown = useRead()(text.text, text.reading)
  const marathi = langOf(text.text) === 'mr'
  // Until a language is chosen, a reading in the page's language is added under the original.
  const wanted: Lang | null = s.readIn ? null : marathi ? (s.lang === 'en' ? 'en' : null) : s.lang === 'mr' || big ? 'mr' : null
  const reading = wanted ? text.reading[wanted] || (r => r.how === 'written' ? r.text : '')(read(text.text, wanted)) : ''
  return (
    <section className={`officer ${big ? 'big' : ''}`} aria-label={kind === 'reply' ? t('Officer’s reply', 'अधिकाऱ्याचे उत्तर') : t('Officer’s remark', 'अधिकाऱ्याचा शेरा')}>
      <header>
        <span>{kind === 'reply' ? t('Officer’s reply', 'अधिकाऱ्याचे उत्तर') : t('Officer’s remark', 'अधिकाऱ्याचा शेरा')}</span>
        {at && <small>{at}</small>}
        <Listen text={s.lang === 'mr' && !marathi && reading ? reading : shown.text} lang={s.lang === 'mr' && !marathi && reading ? 'mr' : shown.lang} />
        {toggle && <ReadIn of={text.text} />}
      </header>
      <blockquote lang={shown.lang}>“{highlight(shown.text, shown.text === text.text ? quotes : [])}”</blockquote>
      <Origin shown={shown} text={text.text} />
      {reading && (
        <p className="reading" lang={marathi ? 'en' : 'mr'}><small>{marathi ? 'English reading, not the officer’s own wording' : t('Marathi reading, not the officer’s own wording', 'मराठी भाषांतर. हे अधिकाऱ्याचे मूळ शब्द नाहीत')}</small>{reading}</p>
      )}
    </section>
  )
}

export function RuleCard({ rule }: { rule: Rule }) {
  const t = useT(), { s } = useStore()
  return (
    <section className="rule-card">
      <h2>{t('Approved instruction', 'मंजूर सूचना')} <Listen text={rule.instruction[s.lang]} lang={s.lang} /></h2>
      <p className="instruction">{rule.instruction[s.lang]}</p>
      <p className="fine">
        {rule.id}, {t('version', 'आवृत्ती')} {rule.version}. {t('Source', 'स्रोत')}: {rule.source.ref}, {fmt(rule.source.date)}.{' '}
        {t('In force', 'लागू')} {rule.expiry ? <>{fmt(rule.effective)} {t('to', 'ते')} {fmt(rule.expiry)}</> : <>{fmt(rule.effective)} {t('onwards', 'पासून')}</>}.{' '}
        {rule.origin ? t(`Approved after officers gave the same answer ${rule.origin.same} of ${rule.origin.of} times.`, `अधिकाऱ्यांनी ${rule.origin.of} पैकी ${rule.origin.same} वेळा हेच उत्तर दिल्यानंतर मंजूर.`) : t('Starter rule, to be replaced by the department’s own.', 'हा सुरुवातीचा नियम आहे. त्याजागी विभागाचा स्वतःचा नियम येईल.')}
      </p>
    </section>
  )
}

export function AiCard({ title, children }: { title: string; children: ReactNode }) {
  const t = useT()
  return (
    <section className="ai-card">
      <h2>{title}</h2>
      {children}
      <p className="fine">{t('AI read the remark and chose this text, which was written in advance. These are not the officer’s words.', 'AI ने शेरा वाचून आधीच लिहून ठेवलेला हा मजकूर निवडला आहे. हे अधिकाऱ्याचे शब्द नाहीत.')}</p>
    </section>
  )
}

export const fmt = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return `${d} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]} ${y}`
}

/* ---- Showing why the system did or did not act ---- */

export function Decision({ o, reply }: { o: Outcome; reply?: boolean }) {
  const t = useT()
  if (o.kind === 'withheld') return null // the withheld section explains itself
  const text = {
    rule: o.kind === 'rule' && o.rule.phrases
      ? t('The department has an approved instruction for exactly this remark. AI was not used.', 'नेमक्या याच शेऱ्यासाठी विभागाची मंजूर सूचना आहे. AI वापरलेले नाही.')
      : t('This remark uses a standard code, so you see the approved instruction for it. AI was not used.', 'या शेऱ्यात ठरलेला कोड आहे, म्हणून त्यासाठीची मंजूर सूचना दाखवली आहे. AI वापरलेले नाही.'),
    explain: reply
      ? t('The reply says what to correct, and a current rule supports it.', 'काय दुरुस्त करायचे हे उत्तरात सांगितले आहे आणि ते सध्याच्या नियमात बसते.')
      : t('The remark says what to correct, and a current rule supports it.', 'काय दुरुस्त करायचे हे शेऱ्यात सांगितले आहे आणि ते सध्याच्या नियमात बसते.'),
    ask: t('This remark does not say what to correct. You can ask the officer who reviewed your application.', 'काय दुरुस्त करायचे हे या शेऱ्यात सांगितलेले नाही. तुमचा अर्ज तपासणाऱ्या अधिकाऱ्याला तुम्ही विचारू शकता.'),
  }[o.kind]
  return <p className="decision">{text}</p>
}

export function Checks({ checks, open }: { checks: Check[]; open?: boolean }) {
  const t = useT(), { s } = useStore()
  const failed = checks.filter(c => !c.pass).length
  return (
    <details className="more" open={open}>
      <summary>{t('How the rule was checked', 'नियम कसा तपासला')} <small>{failed ? t(`${failed} failed`, `${failed} अयशस्वी`) : t(`${checks.length} checks`, `${checks.length} तपासण्या`)}</small></summary>
      <ul className="checks">
        {checks.map(c => (
          <li key={c.id} className={c.bypassed ? 'off' : c.pass ? 'pass' : 'fail'}>
            {CHECK_NAMES[c.id][s.lang]}
            <b>{c.bypassed ? t('Did not run', 'तपासणी झाली नाही') : c.pass ? t('Passed', 'यशस्वी') : t('Failed', 'अयशस्वी')}</b>
          </li>
        ))}
      </ul>
      <p className="fine">{t('Fixed program rules make these checks. The AI cannot approve its own answer.', 'या तपासण्या ठरलेल्या प्रोग्राम नियमांनी होतात. AI स्वतःचे उत्तर मंजूर करू शकत नाही.')}</p>
    </details>
  )
}

export function ModelInput({ remark, used }: { remark: string; used: boolean }) {
  const t = useT()
  return (
    <details className="more">
      <summary>{t('What the AI receives', 'AI ला कोणती माहिती दिली जाते')} <small>{used ? t('Remark text only', 'फक्त शेऱ्याचा मजकूर') : t('Nothing, AI not used', 'काहीही नाही, AI वापरले नाही')}</small></summary>
      {used && <p className="model-input" lang="en">{redact(remark)}</p>}
      <p className="fine">{used
        ? t('Numbers, amounts, references and names it can recognise are removed first. Application number, identity details, income and uploads are never included. Inputs are to be discarded after use and never used for training.', 'आधी क्रमांक, रकमा, संदर्भ आणि ओळखता येणारी नावे काढली जातात. अर्ज क्रमांक, ओळख, उत्पन्न आणि अपलोड केलेली कागदपत्रे कधीही दिली जात नाहीत. वापरानंतर ही माहिती पुसली जाईल आणि AI ला शिकवण्यासाठी वापरली जाणार नाही.')
        : t('A known code goes straight to the approved rule.', 'ठरलेला कोड थेट मंजूर नियमाशी जोडला जातो.')}</p>
    </details>
  )
}

export function Timeline({ id }: { id: CaseId }) {
  const { s } = useStore(), t = useT()
  return (
    <section className="timeline" aria-label={t('What has happened', 'आतापर्यंत काय झाले')}>
      <h2>{t('History', 'आतापर्यंत काय झाले')}</h2>
      <ol>{s.cases[id].timeline.map((e, i) => <li key={i}><small>{e.at}</small>{e.text[s.lang]}</li>)}</ol>
    </section>
  )
}

/** The one thing to do now, in a few words. It is the title of every application page. */
export function nextStep(c: Application, o: Outcome | undefined, t: (en: string, mr: string) => string): { title: string; more?: string } {
  const direct = directOf(c), said = (l: L) => t(l.en, l.mr)
  if (c.stage === 'issued') return { title: t('Your certificate is ready', 'तुमचे प्रमाणपत्र तयार आहे') }
  if (c.stage === 'sent') return { title: t('Wait for the office to reply', 'कार्यालयाच्या उत्तराची वाट पाहा'), more: t(`Your question is with the ${deskName(c).en}. You do not need to visit to check.`, `तुमचा प्रश्न पाठवला आहे: ${deskName(c).mr}. चौकशीसाठी जाण्याची गरज नाही.`) }
  if (c.stage === 'resubmitted' && !c.returns) return { title: t('Nothing to do now', 'आता काहीही करायचे नाही'), more: t(`Your application is with the ${deskName(c).en}.`, `तुमचा अर्ज तपासणीसाठी गेला आहे: ${deskName(c).mr}.`) }
  if (c.stage === 'resubmitted') return { title: t('Nothing to do now', 'आता काहीही करायचे नाही'), more: t(`Your corrected application is with the ${deskName(c).en}.`, `दुरुस्त केलेला अर्ज तपासणीसाठी गेला आहे: ${deskName(c).mr}.`) }
  if (direct?.own) return { title: t('Do what the officer asked', 'अधिकाऱ्याने सांगितल्याप्रमाणे करा') }
  if (direct) return {
    document: { title: t(`Attach: ${direct.detail.en}`, `जोडा: ${direct.detail.mr}`) },
    entry: { title: t('Correct one entry in the form', 'अर्जातील एक नोंद दुरुस्त करा'), more: said(direct.detail) },
    visit: { title: t('Visit the tehsil office once', 'एकदा तहसील कार्यालयात जा'), more: t(`Bring: ${direct.detail.en}`, `सोबत न्या: ${direct.detail.mr}`) },
    wait: { title: t('Nothing to do now', 'आता काहीही करायचे नाही'), more: said(direct.detail) },
  }[direct.kind]
  if (o?.kind === 'ask') return { title: t('Ask the officer what to correct', 'काय दुरुस्त करायचे ते अधिकाऱ्याला विचारा'), more: o.unread ? said(o.missing) : o.problems.length > 1 ? t('The remark names more than one problem. Your question is ready.', 'शेऱ्यात एकापेक्षा जास्त अडचणी आहेत. तुमचा प्रश्न तयार आहे.') : o.problem === 'vague' ? t('The remark does not say enough. The question is ready for you.', 'शेऱ्यात पुरेशी माहिती नाही. तुमच्यासाठी प्रश्न तयार आहे.') : t(`The remark is about ${PROBLEMS[o.problem].about.en}, but not what to do.`, `शेरा ${PROBLEMS[o.problem].about.mr} आहे, पण काय करायचे ते सांगितलेले नाही.`) }
  if (o?.kind === 'rule' || (o?.kind === 'explain' && !o.bypassed)) return {
    replace_readable: { title: t('Send a copy that can be read', 'वाचता येईल अशी प्रत पाठवा'), more: t('The document stays the same. Only the copy changes.', 'कागदपत्र तेच राहील. फक्त प्रत बदलायची आहे.') },
    replace_full_page: { title: t('Send a copy that shows the whole page', 'पूर्ण पान दिसेल अशी प्रत पाठवा'), more: t('The document stays the same. Only the copy changes.', 'कागदपत्र तेच राहील. फक्त प्रत बदलायची आहे.') },
    sign_again: { title: t('Sign the self-declaration and send it again', 'स्वघोषणापत्रावर सही करून पुन्हा पाठवा') },
    use_earlier_layout: { title: said(o.rule.instruction) }, ask_officer: { title: said(o.rule.instruction) }, buy_affidavit: { title: said(o.rule.instruction) },
  }[o.rule.action]
  if (o?.kind === 'withheld') return { title: t('Ask the reviewing office', 'तपासणाऱ्या कार्यालयाला विचारा'), more: t('There is no current approved instruction for this remark.', 'या शेऱ्यासाठी सध्या लागू असलेली मंजूर सूचना नाही.') }
  return { title: t('Compare before you do anything', 'काहीही करण्यापूर्वी तुलना करा') }
}

/** The portal's name in plain text, never its own logo. */
export const PortalName = () => { const { s } = useStore(); return <><span lang="mr" className={s.lang === 'mr' ? undefined : 'long'}>आपले सरकार</span> <span lang="en" className={s.lang === 'en' ? undefined : 'long'}>Aaple Sarkar</span></> }

/** Sudhaar's place on a portal page. Everything inside is Sudhaar. Everything outside is the portal. */
export function SudhaarPanel({ title, more, children }: { title?: string; more?: string; children: React.ReactNode }) {
  const { do: go } = useStore(), t = useT()
  return (
    <section className="sudhaar" aria-label={t('Sudhaar, help with this remark', 'सुधार, या शेऱ्यासाठी मदत')}>
      <header><SudhaarLogo /><button type="button" className="text-link" onClick={() => go({ t: 'go', route: 'how' })}>{t('How it decides', 'निर्णय कसा होतो')}</button></header>
      <div className="sudhaar-body">
        {title && <div><h2 className="step-title">{title}</h2>{more && <p className="lead">{more}</p>}</div>}
        {children}
      </div>
    </section>
  )
}

/** The published route of an application, with the point it has reached. */
export function Tracker({ c }: { c?: Application }) {
  const t = useT(), { s } = useStore()
  type Node = { label: string; note?: string; state: 'done' | 'back' | 'now' | 'next' }
  const known = !c || c.deskKnown
  const stops = known ? ALL_DESKS.map(d => d[s.lang]) : [t('Tehsil office', 'तहसील कार्यालय')]
  const at = !c ? -1 : known ? c.desk : 0
  const note = !c ? undefined : c.stage === 'returned' ? t('Returned here', 'इथून परत आला') : c.stage === 'sent' ? t('Has your question', 'तुमचा प्रश्न यांच्याकडे आहे') : c.stage === 'replied' ? t('Replied to you', 'उत्तर दिले') : t('Checking now', 'तपासणी सुरू आहे')
  const nodes: Node[] = [
    { label: t('You applied', 'तुम्ही अर्ज केला'), state: c ? 'done' : 'next' },
    ...stops.map((label, i): Node => !c ? { label, state: 'next' } : c.stage === 'issued' || i < at ? { label, state: 'done' } : i > at ? { label, state: 'next' }
      : { label, note, state: c.stage === 'returned' ? 'back' : 'now' }),
    { label: t('Certificate', 'प्रमाणपत्र'), note: c?.stage === 'issued' ? t('Issued', 'तयार आहे') : undefined, state: c?.stage === 'issued' ? 'done' : 'next' },
  ]
  return (
    <ol className={`tracker ${c ? '' : 'plain-route'}`} aria-label={t('Where the application is', 'अर्ज कुठे आहे')}>
      {nodes.map((n, i) => <li key={i} className={n.state === 'back' ? 'back-here' : n.state} aria-current={n.state === 'back' || n.state === 'now' ? 'step' : undefined}><b>{n.label}</b>{n.note && <small>{n.note}</small>}</li>)}
    </ol>
  )
}

/** Dates are optional. They show how long it has taken and what the certificate is needed for. */
export function KeyDates({ c }: { c: Application }) {
  const t = useT(), { do: go } = useStore()
  const [edit, setEdit] = useState(false)
  const left = c.needBy ? daysBetween(TODAY, c.needBy) : undefined
  const age = c.applied ? daysBetween(c.applied, TODAY) : undefined
  const set = (patch: Partial<Application>) => go({ t: 'details', id: c.id, patch })
  const input = (id: string, label: string, value: string | undefined, key: 'applied' | 'returned' | 'needBy', max?: string, min?: string) =>
    <label>{label}<input type="date" id={id} value={value ?? ''} max={max} min={min} onChange={e => set({ [key]: e.target.value || undefined })} /></label>
  const over = age !== undefined && age > NOTIFIED_DAYS
  if (c.stage === 'issued') return null
  return (
    <section className="dates">
      <h2>{t('Dates', 'तारखा')}</h2>
      {edit ? (
        <div className="date-form">
          {input('d-applied', t('Applied on', 'अर्ज केल्याची तारीख'), c.applied, 'applied', TODAY)}
          {input('d-returned', t('Returned on', 'परत आल्याची तारीख'), c.returned, 'returned', TODAY)}
          {input('d-need', t('Needed by', 'कधीपर्यंत हवे'), c.needBy, 'needBy', undefined, TODAY)}
          <label>{t('Needed for', 'कशासाठी हवे')}<input id="d-for" value={c.needFor ?? ''} onChange={e => set({ needFor: e.target.value || undefined })} /></label>
          <Btn kind="plain" onClick={() => setEdit(false)}>{t('Done', 'झाले')}</Btn>
        </div>
      ) : (
        <>
          {age !== undefined && <DayLine age={age} left={left} />}
          {left !== undefined && <p className={left <= 7 ? 'urgent' : ''}><b>{left < 0 ? t('The date you needed it by has passed', 'हवी असलेली तारीख उलटली आहे') : left === 0 ? t('Needed today', 'आजच हवे आहे') : t(`Needed in ${left} ${left === 1 ? 'day' : 'days'}`, `${left} दिवसांत हवे आहे`)}</b>{c.needFor ? <><br />{t('For', 'यासाठी')}: {c.needFor}</> : null}</p>}
          {age !== undefined && <p>{age === 0 ? t('You applied today.', 'तुम्ही आज अर्ज केला.') : t(`${age} ${age === 1 ? 'day' : 'days'} since you applied.`, `अर्ज करून ${age} दिवस झाले.`)} <span className="fine">{t(`The notified service time is ${NOTIFIED_DAYS} days, counted from a complete application.`, `पूर्ण अर्ज मिळाल्यापासून ${NOTIFIED_DAYS} दिवसांत सेवा देणे अपेक्षित आहे.`)}</span></p>}
          {over && <Btn kind="link" onClick={() => go({ t: 'go', route: 'help' })}>{t('What you can do about a delay', 'उशीर झाल्यास काय करता येईल')}</Btn>}
          {<Btn icon="calendar" kind="link" id="edit-dates" onClick={() => setEdit(true)}>{c.applied || c.needBy ? t('Change dates', 'तारखा बदला') : t('Add the dates', 'तारखा जोडा')}</Btn>}
        </>
      )}
    </section>
  )
}

/** Applied, today, day 15 and the date it is needed, drawn to one scale. */
function DayLine({ age, left }: { age: number; left?: number }) {
  const t = useT(), need = left === undefined ? undefined : age + left, end = Math.max(NOTIFIED_DAYS, age, need ?? 0), at = (d: number) => `${Math.min(100, Math.max(0, (d / end) * 100))}%`
  return (
    <div className="dayline" role="img" aria-label={t(`Day ${age}. The notified time is ${NOTIFIED_DAYS} days.${need !== undefined ? ` Needed on day ${need}.` : ''}`, `${age} वा दिवस. अपेक्षित मुदत ${NOTIFIED_DAYS} दिवस.${need !== undefined ? ` ${need} व्या दिवशी हवे.` : ''}`)}>
      <div className="bar"><i style={{ width: at(age) }} /><b style={{ left: at(NOTIFIED_DAYS) }} />{need !== undefined && need > 0 && <b className="need" style={{ left: at(need) }} />}</div>
      <p><span>{t(`Day ${age}`, `दिवस ${age}`)}</span><span>{need !== undefined && need > NOTIFIED_DAYS ? t('Needed', 'हवे') : t('Day 15', 'दिवस 15')}</span></p>
    </div>
  )
}

export function Checklist({ field }: { field: Field }) {
  const t = useT(), { s } = useStore(), list = CHECKLIST[field]
  if (field !== 'income_proof' && !list) return null
  return (
    <details className="more">
      <summary>{t('What the department’s checklist says', 'विभागाच्या यादीत काय दिले आहे')}</summary>
      {list ? <div><p>{list.rule[s.lang]}:</p><ul className="plain two">{list.items.map(i => <li key={i.en}>{i[s.lang]}</li>)}</ul></div> : <p>{INCOME_NOTE[s.lang]}</p>}
    </details>
  )
}

/* ---- Report a wrong suggestion ---- */

export function ReportButton({ id, viaOperator = false, big }: { id: CaseId; viaOperator?: boolean; big?: boolean }) {
  const { do: go } = useStore()
  return (
    <button type="button" className={big ? 'btn danger wide' : 'btn link'} onClick={() => go({ t: 'report', id, viaOperator })}>
      <Icon name="flag" /><span>This looks wrong. Ask for review. <span className="nowrap" lang="mr">/ चूक कळवा</span></span>
    </button>
  )
}

const REASONS: L[] = [
  { en: 'The officer did not ask for this', mr: 'अधिकाऱ्याने हे मागितलेले नाही' },
  { en: 'It would cost me money', mr: 'यासाठी मला खर्च येईल' },
  { en: 'I was told something different', mr: 'मला वेगळेच सांगितले होते' },
]
export function ReportReceipt({ id }: { id: CaseId }) {
  const { s, do: go } = useStore(), t = useT()
  const inc = s.incidents.find(i => i.ref === s.cases[id].reviewRef)
  const [reason, setReason] = useState(''), [spent, setSpent] = useState(false)
  if (!inc) return null
  return (
    <section className="report" aria-live="polite">
      <h2>{t('Your report is recorded', 'तुम्ही कळवलेली चूक नोंदवली आहे')}</h2>
      <p className="ref"><small>{t('Review reference', 'संदर्भ क्रमांक')}</small><strong>{inc.ref}</strong></p>
      <div className="disputed">
        <small>{t('Do not act on this suggestion', 'या सूचनेनुसार काही करू नका')}</small>
        <s>{inc.disputed[s.lang]}</s>
        <span>{inc.ruleId === 'RULE-07' ? t('The officer’s remark does not ask for this.', 'अधिकाऱ्याच्या शेऱ्यात हे मागितलेले नाही.') : t('Compare it with the officer’s words before you do anything.', 'काहीही करण्यापूर्वी अधिकाऱ्याच्या शब्दांशी तुलना करा.')}</span>
      </div>
      <ul className="plain">
        {inc.ruleId === 'RULE-07' && <li><b>{t('Do not pay for anything because of it.', 'त्यासाठी कोणताही खर्च करू नका.')}</b></li>}
        <li>{t('You can still correct your application in the usual way.', 'तुम्ही नेहमीच्या पद्धतीने अर्ज दुरुस्त करू शकता.')}</li>
        <li>{t('Asking for review does not extend a deadline.', 'चूक कळवल्याने मुदत वाढत नाही.')}</li>
        <li>{t('A Revenue reviewer aims to confirm the fix within one working day.', 'महसूल परीक्षक एका कामकाजाच्या दिवसात चूक दुरुस्त झाल्याची खात्री करण्याचा प्रयत्न करतील.')}</li>
      </ul>
      {inc.reason === undefined ? (
        <fieldset className="reason">
          <legend>{t('Tell the reviewer why (optional)', 'कारण सांगा (हवे असल्यास)')}</legend>
          <div>
            {REASONS.map(r => <label className="tick" key={r.en}><input type="radio" name={`why-${id}`} checked={reason === r[s.lang]} onChange={() => setReason(r[s.lang])} />{r[s.lang]}</label>)}
          </div>
          <label htmlFor={`why-${id}`}>{t('Or write it in your own words', 'किंवा तुमच्या शब्दांत लिहा')}</label>
          <input id={`why-${id}`} value={reason} onChange={e => setReason(e.target.value)} />
          <label className="tick"><input type="checkbox" id={`spent-${id}`} checked={spent} onChange={e => setSpent(e.target.checked)} />{t('I have already spent money or acted on this', 'मी आधीच खर्च केला आहे किंवा त्यानुसार काही केले आहे')}</label>
          <Btn icon="plus" kind="plain" disabled={!reason.trim() && !spent} onClick={() => go({ t: 'reason', ref: inc.ref, reason: reason.trim() || t('No reason given', 'कारण दिले नाही'), spent })}>{t('Add to my report', 'हे कारण जोडा')}</Btn>
        </fieldset>
      ) : <p className="fine">{t('Reason added:', 'जोडलेले कारण:')} {inc.reason}</p>}
    </section>
  )
}

export const LangSwitch = ({ value, onChange, label }: { value: Lang; onChange: (l: Lang) => void; label: string }) => (
  <div className="seg" role="group" aria-label={label}>
    <button type="button" aria-pressed={value === 'en'} onClick={() => onChange('en')} lang="en">English</button>
    <button type="button" aria-pressed={value === 'mr'} onClick={() => onChange('mr')} lang="mr">मराठी</button>
  </div>
)
