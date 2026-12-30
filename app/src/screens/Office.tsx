import { Icon, type IconName } from '../portal/Icon'
import { Helped, SudhaarLogo } from '../logo'
import { useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { FAIL_REASON, useStore, useT, withOffice } from '../store'
import type { Application, CaseId, Field, L } from '../engine/types'
import { ALL_DESKS, FIELDS, NOTIFIED_DAYS, asOfficerText, daysBetween, deskName, directOf } from '../engine/cases'
import { Chai } from '../art'
import { clarity } from '../engine/clarity'
import { decide } from '../engine/pipeline'
import { fromWords, picksFor, type Pick, type Reply } from '../engine/replies'
import { word } from '../reader/wording'
import { scopeOf } from '../reader/scope'
import { TODAY } from '../engine/rules'
import { phrase } from '../engine/validate'
import { papersFor } from '../formValues'
import { both, langOf, read } from '../translate'
import { Btn, Officer, ReadIn, nextStep, usePart, useRead } from '../ui'
import { FileView, Sent } from '../flows'
import { FormEntries } from '../FormEntries'
import { RemarkBox } from '../Remark'

const left = (c: Application) => c.needBy ? daysBetween(TODAY, c.needBy) : undefined
const age = (c: Application) => c.applied ? daysBetween(c.applied, TODAY) : undefined
type Show = 'all' | 'question' | 'corrected' | 'soon' | 'late'
const SHOW: Record<Show, (c: Application) => boolean> = {
  all: () => true, question: c => c.stage === 'sent', corrected: c => c.stage === 'resubmitted' && c.returns > 0,
  soon: c => { const d = left(c); return d !== undefined && d <= 7 }, late: c => (age(c) ?? 0) > NOTIFIED_DAYS,
}
const byNeed = (a: Application, b: Application) => (a.needBy ?? '9').localeCompare(b.needBy ?? '9') || (a.applied ?? '9').localeCompare(b.applied ?? '9')

/** Search finds a word in either language. */
const inBoth = (text: string) => `${text} ${read(text, langOf(text) === 'en' ? 'mr' : 'en').text}`

/** Questions and corrected applications waiting at the tehsil office. New arrivals first, then the most urgent. */
export function Office() {
  const { s, do: go, top, pane } = useStore(), t = useT(), inWords = useRead()
  const [show, setShow] = useState<Show>('all'), [desk, setDesk] = useState(''), [find, setFind] = useState(''), wanted = useDeferredValue(find)
  const [picked, setPicked] = useState<CaseId | undefined>(() => { const id = pane ? s.panes.phone.scenario : s.left?.scenario; return id && withOffice(s.cases[id]) ? id : undefined }), came = useRef(!!picked), [reading, setReading] = useState(false), [done, setDone] = useState('')
  const waiting = useMemo(() => Object.values(s.cases).filter(withOffice), [s.cases])
  const inDesk = waiting.filter(c => desk === '' || (c.deskKnown && c.desk === Number(desk)))
  const queue = inDesk.filter(SHOW[show]).filter(c => { const q = phrase(wanted); return !q || phrase([c.ref, inBoth(c.remark.text), c.proofType.en, c.proofType.mr, inBoth(c.needFor ?? ''), inBoth(c.sent?.text ?? '')].join(' ')).includes(q) })
  const fresh = queue.filter(c => c.arrived).sort((a, b) => b.arrived! - a.arrived!), rest = queue.filter(c => !c.arrived).sort(byNeed), order = [...fresh, ...rest]
  const open = order.find(c => c.id === picked) ?? order[0]
  const newest = fresh[0]?.id
  // Work that has just come in is opened at once, unless the officer is already busy with something they chose.
  // It opens on the application the citizen has in front of them, when that one is waiting here.
  useEffect(() => { if (came.current) { came.current = false; return } if (newest) setPicked(newest) }, [newest])
  const pick = (id: CaseId) => { setPicked(id); setReading(true); setDone(''); top() }
  const finish = (m: string) => { const i = order.findIndex(c => c.id === open?.id); setPicked(order[i + 1]?.id); setReading(false); setDone(m); top() }
  const step = (n: number) => { const i = order.findIndex(c => c.id === open?.id), to = order[i + n]; if (to) { setPicked(to.id); setTimeout(() => document.querySelector(`[data-queue="${to.id}"]`)?.scrollIntoView({ block: 'nearest' })) } }
  const kind = (c: Application) => !c.returns ? t('New', 'नवीन') : c.stage === 'sent' ? t('Question', 'प्रश्न') : c.stage === 'resubmitted' ? t('Corrected', 'दुरुस्त') : directOf(c)?.kind === 'visit' ? t('Visit', 'भेट') : t('In progress', 'सुरू आहे')
  const tiles: [Show, string][] = [['all', t('Waiting', 'प्रलंबित')], ['question', t('Questions', 'प्रश्न')], ['corrected', t('Corrected', 'दुरुस्त केलेले')], ['soon', t('Needed in 7 days', '7 दिवसांत हवे')], ['late', t('Past 15 days', '15 दिवस उलटले')]]
  const row = (c: Application) => {
    const d = left(c), a = age(c)
    return (
      <li key={c.id}>
        <button type="button" data-queue={c.id} aria-current={c.id === open?.id ? 'true' : undefined} onClick={() => pick(c.id)}>
          <b>{c.ref}</b><span>{kind(c)}</span>
          {!c.returns ? <q>{t('Income certificate', 'उत्पन्न प्रमाणपत्र')}</q> : <q>{(c.stage === 'sent' ? inWords(c.sent!.text) : inWords(c.remark.text, c.remark.reading)).text}</q>}
          <small>{d !== undefined && <em className={d <= 7 ? 'urgent' : ''}>{d < 0 ? t('Date passed', 'तारीख उलटली') : d === 0 ? t('Needed today', 'आजच हवे') : t(`Needed in ${d} ${d === 1 ? 'day' : 'days'}`, `${d} दिवसांत हवे`)}</em>}{a !== undefined && <span className={a > NOTIFIED_DAYS ? 'late' : ''}>{t(`Day ${a}`, `दिवस ${a}`)}</span>}</small>
        </button>
      </li>
    )
  }
  return (
    <div className="office">
      <div className="band">
        <div className="wrap wide">
          <h1>{t('Tehsil office', 'तहसील कार्यालय')}</h1>
          <div className="counts" role="group" aria-label={t('Show', 'दाखवा')}>{tiles.map(([k, label]) => <button type="button" key={k} data-show={k} aria-pressed={show === k} onClick={() => { setShow(k); setReading(false) }}><b>{inDesk.filter(SHOW[k]).length}</b>{label}</button>)}</div>
        </div>
      </div>
      <div className="wrap wide page-body">
        <div className="toast-slot" aria-live="polite">{done && <p className="toast" role="status"><span>{done}</span>{s.undo && <button type="button" id="undo" onClick={() => { const id = s.undo!.before.id; go({ t: 'undo' }); setDone(''); setShow('all'); setPicked(id) }}>{t('Undo', 'मागे घ्या')}</button>}</p>}</div>
        <div className={`desk ${reading ? 'reading' : ''}`}>
          <div className="queue-side">
            <div className="tools">
              <input id="find" type="search" value={find} placeholder={t('Number, remark or purpose', 'क्रमांक, शेरा किंवा कारण')} aria-label={t('Search', 'शोधा')} onChange={e => setFind(e.target.value)} />
              <select id="desk-filter" value={desk} aria-label={t('Desk', 'अधिकारी')} onChange={e => setDesk(e.target.value)}><option value="">{t('All desks', 'सर्व अधिकारी')}</option>{ALL_DESKS.map((d, i) => <option key={i} value={i}>{d[s.lang]}</option>)}</select>
            </div>
            {order.length === 0 ? (
              <section className="empty">{!find && !desk && show === 'all' && <Chai />}<h2>{find || desk || show !== 'all' ? t('Nothing matches', 'जुळणारे काही नाही') : t('Nothing is waiting', 'काहीही प्रलंबित नाही')}</h2><p>{find || desk || show !== 'all' ? t('Change the search or the filter.', 'शोध किंवा निवड बदला.') : t('When an applicant asks a question or resubmits a correction, it appears here with their application.', 'अर्जदाराने प्रश्न विचारला किंवा दुरुस्त अर्ज सादर केला की तो इथे दिसेल.')}</p></section>
            ) : (
              <div className="queue" onKeyDown={e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); step(e.key === 'ArrowDown' ? 1 : -1) } }}>
                {fresh.length > 0 && <><h2>{t('Just arrived', 'आत्ताच आलेले')}</h2><ul id="fresh">{fresh.map(row)}</ul></>}
                {rest.length > 0 && <>{fresh.length > 0 && <h2>{t('Waiting, most urgent first', 'प्रलंबित, तातडीचे आधी')}</h2>}<ul aria-label={t('Waiting', 'प्रलंबित')}>{rest.map(row)}</ul></>}
              </div>
            )}
          </div>
          {open && <div className="item-side"><button type="button" className="back to-list" onClick={() => setReading(false)}>{t('Back to the list', 'यादीकडे परत')}</button><Item key={open.id + open.stage + open.desk} c={open} done={finish} /></div>}
        </div>
      </div>
    </div>
  )
}

/** Which part of a new application the remark is about. Sudhaar opens on that part of the applicant's file. */
const PartPick = ({ value, set }: { value: Field; set: (f: Field) => void }) => {
  const { s } = useStore(), t = useT()
  return <label className="part-pick">{t('Part of the application', 'अर्जातील भाग')}<select id="r-part" value={value} onChange={e => set(e.target.value as Field)}>{(['income_proof', 'identity_proof', 'address_proof', 'self_declaration', 'form_entry'] as Field[]).map(f => <option key={f} value={f}>{FIELDS[f][s.lang]}</option>)}</select></label>
}

function Item({ c, done }: { c: Application; done: (m: string) => void }) {
  const { s, do: go } = useStore(), t = useT(), short = usePart()
  const [returning, setReturning] = useState(false), [part, setPart] = useState<Field>(c.field)
  const days = age(c), need = left(c)
  const accept = () => {
    go({ t: 'accept', id: c.id })
    done(c.desk === 2 ? t(`${c.ref}: certificate issued`, `${c.ref}: प्रमाणपत्र दिले`) : t(`${c.ref}: passed to the ${ALL_DESKS[c.desk + 1].en}`, `${c.ref}: ${ALL_DESKS[c.desk + 1].mr} यांच्याकडे पाठवला`))
  }
  return (
    <article className="item stack">
      <header><h2>{c.ref}</h2>{c.remark.text && <ReadIn of={c.remark.text} />}<p>{!c.returns ? t('Income certificate, new application', 'उत्पन्न प्रमाणपत्र, नवीन अर्ज') : c.proofType[s.lang]}{!!c.returns && c.attached && <>: {short(c.attached)}</>}</p></header>
      <dl className="facts four">
        <div><dt>{t('Desk', 'कोणाकडे')}</dt><dd>{c.deskKnown ? deskName(c)[s.lang] : t('Not stated', 'सांगितलेले नाही')}</dd></div>
        {days !== undefined && <div><dt>{t('Applied', 'अर्ज करून')}</dt><dd className={days > NOTIFIED_DAYS ? 'urgent' : ''}>{days === 0 ? t('Today', 'आजच') : t(`${days} ${days === 1 ? 'day' : 'days'} ago`, `${days} दिवस`)}</dd></div>}
        {need !== undefined && <div><dt>{t('Needed', 'कधी हवे')}</dt><dd className={need <= 7 ? 'urgent' : ''}>{need < 0 ? t('Date passed', 'तारीख उलटली') : t(`in ${need} ${need === 1 ? 'day' : 'days'}`, `${need} दिवसांत`)}</dd></div>}
        {c.needFor && <div><dt>{t('For', 'यासाठी')}</dt><dd>{short(c.needFor)}</dd></div>}
      </dl>
      {!c.returns && c.form && <FormEntries form={c.form} docs />}
      {c.remark.text && <Officer text={c.remark} toggle={false} />}
      <Sent id={c.id} named />
      {c.reply && <Officer text={c.reply.text} kind="reply" at={c.reply.at} />}
      {c.stage === 'sent' && (
        <ReplyForm key={c.id} c={c} title={t('Your reply', 'तुमचे उत्तर')} button={t('Send the reply', 'उत्तर पाठवा')}
          send={r => { go({ t: 'answer', id: c.id, ...r }); done(t(`${c.ref}: reply sent`, `${c.ref}: उत्तर पाठवले`)) }} />
      )}
      {c.stage !== 'sent' && (
        <>
          {c.stage === 'resubmitted' && !!c.returns && <section><h2>{t('What the applicant sent', 'अर्जदाराने काय पाठवले')}</h2><FileView c={c} /></section>}
          {returning
            ? <ReplyForm key={part} c={{ ...c, field: part }} remark part={!c.returns ? <PartPick value={part} set={setPart} /> : undefined} title={c.returns ? t('New remark for the applicant', 'अर्जदारासाठी नवीन शेरा') : t('What has to be corrected?', 'काय दुरुस्त करायचे आहे?')} button={t('Return the application', 'अर्ज परत पाठवा')} cancel={() => setReturning(false)}
                send={r => { go({ t: 'sendBack', id: c.id, remark: r.text, direct: r.direct, field: part }); done(t(`${c.ref}: returned to the applicant`, `${c.ref}: अर्जदाराकडे परत पाठवला`)) }} />
            : <div className="actions">
                <Btn icon="check" id="accept" onClick={accept}>{c.desk === 2 ? t('Approve and issue the certificate', 'मंजूर करा आणि प्रमाणपत्र द्या') : t(`Accept and pass to the ${ALL_DESKS[c.desk + 1].en}`, `स्वीकारा आणि ${ALL_DESKS[c.desk + 1].mr} यांच्याकडे पाठवा`)}</Btn>
                <Btn icon="back" kind="plain" id="return-again" onClick={() => setReturning(true)}>{c.returns ? t('Return it again', 'पुन्हा परत पाठवा') : t('Return for correction', 'दुरुस्तीसाठी परत पाठवा')}</Btn>
              </div>}
        </>
      )}
    </article>
  )
}

/**
 * A picked line gives the applicant one exact next step. Free text is still allowed. It is read here the same
 * way the applicant's screen will read it, so a vague remark is noticed before it goes out.
 */
const PICK_ICON: Record<Pick | 'own', IconName> = { readable: 'eye', full: 'page', signed: 'sign', document: 'plus', entry: 'correct', visit: 'office', wait: 'clock', own: 'ask' }
function ReplyForm({ c, remark, part, title, button, send, cancel }: { c: Application; /** A remark rather than an answer: common wordings are completed while typing. */ remark?: boolean; part?: ReactNode; title: string; button: string; send: (r: Reply) => void; cancel?: () => void }) {
  const { s } = useStore(), t = useT()
  const [choice, setChoice] = useState<Pick | 'own' >()
  const [paper, setPaper] = useState(''), [detail, setDetail] = useState(''), [own, setOwn] = useState(''), box = useRef<HTMLElement>(null)
  // The wording is drafted from what the officer picked. Once they change it, it is theirs.
  const [edit, setEdit] = useState<string>(), [rough, setRough] = useState('')
  useEffect(() => { setDetail(''); setPaper(''); setEdit(undefined) }, [choice])
  const papers = papersFor(c.field), listed = papers.flatMap(([f, items]) => items.map(l => ({ key: `${f}/${l.en}`, l }))).find(x => x.key === paper)?.l, typed = choice !== 'document' || paper === 'other'
  const names: Record<Pick, string> = {
    readable: t('The same document, a copy that can be read', 'तेच कागदपत्र, वाचता येईल अशी प्रत'), full: t('The same document, showing the full page', 'तेच कागदपत्र, पूर्ण पान दिसेल असे'),
    signed: t('The same self-declaration, signed', 'तेच स्वघोषणापत्र, सही करून'), document: t('A different or extra document', 'वेगळे किंवा आणखी एक कागदपत्र'),
    entry: t('A correction to an entry in the form', 'अर्जातील एका नोंदीची दुरुस्ती'), visit: t('A visit to the office', 'कार्यालयात भेट'), wait: t('Nothing. The office will handle it', 'काहीही नाही. कार्यालय पाहून घेईल'),
  }
  const ask: Partial<Record<string, string>> = {
    document: t('Name of the document', 'कागदपत्राचे नाव'), entry: t('Which entry, and what is wrong with it?', 'कोणती नोंद आणि त्यात काय चूक आहे?'),
    visit: t('What should the applicant bring?', 'अर्जदाराने काय आणावे?'), wait: t('What the office is doing', 'कार्यालय काय करत आहे'),
  }
  const d = typed ? detail.trim() : listed?.[s.lang] ?? '', named: L = !typed && listed ? listed : both(d), needs = !!choice && !!ask[choice]
  const drafted = choice && choice !== 'own' && !(needs && !d) ? word(choice, named, rough || c.remark.text, c.field, s.lang === 'mr', c.attached) : undefined
  const said: Reply | undefined = !choice || (needs && !d) ? undefined
    : choice === 'own' ? (own.trim() ? { text: asOfficerText(own) } : undefined)
    : edit !== undefined ? (edit.trim() ? { text: asOfficerText(edit), direct: drafted?.direct } : undefined) : drafted
  const seen = said && !said.direct ? decide({ officer: said.text, service: c.service, field: c.field, rules: s.rules, today: TODAY }) : undefined
  // An instruction staff have switched off, or that is out of date, stays withheld however well the reply is worded.
  const held = seen?.kind === 'withheld' ? seen.failed.find(f => ['approval', 'status', 'effective', 'expiry', 'source'].includes(f)) : undefined
  // No approved instruction covers it, but the officer has said everything that is needed.
  const full = said && !held && (seen?.kind === 'ask' || seen?.kind === 'withheld') ? fromWords(said.text.text, c.field, both(said.text.text)) : undefined
  const out: Reply | undefined = said && full ? { ...said, direct: full } : said
  // The applicant's page title, worked out by the same code that will show it.
  const step = out && nextStep({ ...c, stage: 'replied', reply: { ...out, at: '' } }, seen, t), score = choice === 'own' ? clarity(own) : undefined
  const points: [boolean, string][] = score ? [[score.which, t('Names the paper or entry', 'कागद किंवा नोंद सांगते')], [score.wrong, t('Says what is wrong with it', 'काय चूक आहे ते सांगते')], [score.todo, t('Says what to do', 'काय करायचे ते सांगते')]] : []
  const vague = !full && (seen?.kind === 'ask' || seen?.kind === 'withheld')
  const scope = vague && said ? scopeOf(said.text.text, c.field) : undefined
  // Part of the way there: say only what is still missing, so the officer knows what to add.
  const have = score ? [score.which, score.wrong, score.todo].filter(Boolean).length : 0
  const missing = !score ? [] : [!score.which && t('Say which paper or entry', 'कोणता कागद किंवा नोंद ते सांगा'), !score.wrong && t('Say what is wrong with it', 'काय चूक आहे ते सांगा'), !score.todo && t('Say what they should do', 'त्यांनी काय करायचे ते सांगा')].filter(x => x !== false)
  const mixed = scope?.kind === 'elsewhere' || scope?.kind === 'unclear'
  const able = full && {
    document: t('They can send the corrected document straight away.', 'ते दुरुस्त कागदपत्र लगेच पाठवू शकतील.'), entry: t('They can correct the entry straight away.', 'ते नोंद लगेच दुरुस्त करू शकतील.'),
    visit: t('They can come to the office prepared.', 'ते तयारीने कार्यालयात येऊ शकतील.'), wait: t('They will know there is nothing to do.', 'काहीही करायचे नाही हे त्यांना समजेल.'),
  }[full.kind]
  return (
    <section className="reply-form" ref={box} onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && out) send(out) }}>
      <div className="write-side">
        <fieldset>
          <legend>{title}</legend>
          {part}
          <p>{t('What does the applicant need to send or do?', 'अर्जदाराने काय पाठवायचे किंवा करायचे आहे?')}</p>
          {[...picksFor(c.field).map(k => [k, names[k]] as const), ['own', t('Write it in my own words', 'माझ्या शब्दांत लिहितो')] as const].map(([k, label]) => <label key={k} className="tick"><input type="radio" name="reply" id={`r-${k}`} checked={choice === k} onChange={() => { if (choice === 'own') setRough(own.trim()); setChoice(k) }} /><Icon name={PICK_ICON[k]} /><span>{label}</span></label>)}
        </fieldset>
        {needs && (
          <div className="fix">
            {choice === 'document' && <>
              <label htmlFor="r-paper">{t('Which document?', 'कोणते कागदपत्र?')}</label>
              <select id="r-paper" value={paper} onChange={e => { setPaper(e.target.value); setEdit(undefined); if (e.target.value === 'other') setTimeout(() => document.getElementById('r-detail')?.focus()) }}>
                <option value="" disabled>{t('Choose a document', 'कागदपत्र निवडा')}</option>
                {papers.map(([f, items]) => <optgroup key={f} label={FIELDS[f][s.lang]}>{items.map(l => <option key={l.en} value={`${f}/${l.en}`}>{l[s.lang]}</option>)}</optgroup>)}
                <option value="other">{t('Others', 'इतर')}</option>
              </select>
            </>}
            {typed && <>
              <label htmlFor="r-detail">{ask[choice!]}</label>
              <input id="r-detail" maxLength={120} value={detail} onChange={e => setDetail(e.target.value)} />
            </>}
          </div>
        )}
        {choice === 'own' && (
          <div className="fix">
            <label htmlFor="r-words">{t('Your words to the applicant', 'अर्जदारासाठी तुमचे शब्द')}</label>
            {remark ? <RemarkBox id="r-words" rows={2} value={own} invalid={false} write={setOwn} /> : <Helped><textarea id="r-words" rows={3} maxLength={600} value={own} onChange={e => setOwn(e.target.value)} /></Helped>}
            <ul className="ticks points" id="points">{points.map(([ok, l]) => <li key={l} className={ok ? 'pass' : 'todo'}>{l}<span className="hide">: {ok ? t('yes', 'हो') : t('not yet', 'अजून नाही')}</span></li>)}</ul>
          </div>
        )}
        {choice && choice !== 'own' && (drafted || edit !== undefined) && (
          <div className="fix wording">
            <label htmlFor="r-draft">{t('Message to the applicant', 'अर्जदारासाठी संदेश')}</label>
            <p className="origin"><b>{edit === undefined || edit === drafted?.text.text ? t('Worded by Sudhaar’s AI from your choice.', 'तुमच्या निवडीवरून सुधारच्या AI ने शब्द मांडले.') : t('Your wording.', 'तुमचे शब्द.')}</b> {t('Change anything.', 'हवे ते बदला.')}</p>
            <Helped><textarea id="r-draft" rows={3} maxLength={600} value={edit ?? drafted?.text.text ?? ''} onChange={e => setEdit(e.target.value)} /></Helped>
          </div>
        )}
        <div className="actions">
          <Btn icon="send" id="send-reply" disabled={!out} onClick={() => out && send(out)}>{button}</Btn>
          {cancel && <Btn kind="plain" onClick={cancel}>{t('Cancel', 'रद्द करा')}</Btn>}
        </div>
      </div>
      <aside className={`mirror ${out ? '' : 'blank'}`} aria-live="polite">
        <header><SudhaarLogo /><small>{vague || full ? t('How clear it is', 'संदेश किती स्पष्ट आहे') : t('What the applicant will see', 'अर्जदाराला असे दिसेल')}</small></header>
        {out && step ? able ? <div id="clear"><strong>{t('They will know what to do', 'काय करायचे ते त्यांना समजेल')}</strong><p>{able}</p><p className="fine">“{out.text.text}”</p></div> : (vague
          ? have > 0 && !mixed && !held && missing.length > 0 ? <div id="almost"><strong>{t('Changes still required', 'अजून हे बदल हवेत')}</strong><ul className="plain">{missing.map(m => <li key={m}>{m}</li>)}</ul></div>
          : <div id="vague"><strong>{held ? t('This instruction is on hold', 'ही सूचना सध्या थांबवली आहे') : mixed ? t('Check which document you mean', 'कोणते कागदपत्र ते पुन्हा पाहा') : t('They will have to ask again', 'त्यांना पुन्हा विचारावे लागेल')}</strong><p>{scope?.kind === 'elsewhere' ? t(`Your words are about another part: ${FIELDS[scope.field].en}. This one is ${FIELDS[c.field].en}.`, `तुमचे शब्द दुसऱ्या भागाबद्दल आहेत: ${FIELDS[scope.field].mr}. हा भाग: ${FIELDS[c.field].mr}.`) : scope?.kind === 'unclear' ? t('It is not clear which document needs a change.', 'कोणत्या कागदपत्रात बदल हवा ते स्पष्ट नाही.') : held ? FAIL_REASON[held][s.lang] : seen!.kind === 'ask' ? seen!.missing[s.lang] : t('No approved instruction matches it.', 'याच्याशी जुळणारी मंजूर सूचना नाही.')}</p>{!mixed && !held && <p className="fine">{t('Pick what they should do from the list. AI will finish the message from your words.', 'त्यांनी काय करायचे ते यादीतून निवडा. तुमच्या शब्दांवरून AI संदेश पूर्ण करेल.')}</p>}</div>
          : <div id="clear"><strong>{step.title}</strong>{step.more && <p>{step.more}</p>}<p className="fine">“{out.text.text}”</p></div>)
          : <p className="fine">{t('Pick or write a reply to see it here.', 'उत्तर निवडा किंवा लिहा. ते इथे दिसेल.')}</p>}
      </aside>
    </section>
  )
}
