import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { reportsOf, useStore, useT, withOffice } from '../store'
import type { Application, CaseId, L } from '../engine/types'
import { ALL_DESKS, NOTIFIED_DAYS, asOfficerText, daysBetween, deskName, directOf, isTest } from '../engine/cases'
import { Chai } from '../art'
import { clarity } from '../engine/clarity'
import { decide } from '../engine/pipeline'
import { picksFor, reply, type Pick, type Reply } from '../engine/replies'
import { TODAY } from '../engine/rules'
import { phrase } from '../engine/validate'
import { CHECKLIST } from '../service'
import { both, langOf, read } from '../translate'
import { Btn, Officer, ReadIn, nextStep, usePart, useRead } from '../ui'
import { FileView, Sent } from '../flows'

const left = (c: Application) => c.needBy ? daysBetween(TODAY, c.needBy) : undefined
const age = (c: Application) => c.applied ? daysBetween(c.applied, TODAY) : undefined
type Show = 'all' | 'question' | 'corrected' | 'soon' | 'late'
const SHOW: Record<Show, (c: Application) => boolean> = {
  all: () => true, question: c => c.stage === 'sent', corrected: c => c.stage === 'resubmitted',
  soon: c => { const d = left(c); return d !== undefined && d <= 7 }, late: c => (age(c) ?? 0) > NOTIFIED_DAYS,
}
const byNeed = (a: Application, b: Application) => (a.needBy ?? '9').localeCompare(b.needBy ?? '9') || (a.applied ?? '9').localeCompare(b.applied ?? '9')

/** Search finds a word in either language. */
const inBoth = (text: string) => `${text} ${read(text, langOf(text) === 'en' ? 'mr' : 'en').text}`

/** Questions and corrected applications waiting at the tehsil office. New arrivals first, then the most urgent. */
export function Office() {
  const { s, do: go, top } = useStore(), t = useT(), inWords = useRead()
  const [show, setShow] = useState<Show>('all'), [desk, setDesk] = useState(''), [find, setFind] = useState(''), wanted = useDeferredValue(find)
  const [picked, setPicked] = useState<CaseId>(), [reading, setReading] = useState(false), [done, setDone] = useState('')
  const waiting = useMemo(() => Object.values(s.cases).filter(withOffice), [s.cases])
  const inDesk = waiting.filter(c => desk === '' || (c.deskKnown && c.desk === Number(desk)))
  const queue = inDesk.filter(SHOW[show]).filter(c => { const q = phrase(wanted); return !q || phrase([c.ref, inBoth(c.remark.text), c.proofType.en, c.proofType.mr, inBoth(c.needFor ?? ''), inBoth(c.sent?.text ?? '')].join(' ')).includes(q) })
  const fresh = queue.filter(c => c.arrived).sort((a, b) => b.arrived! - a.arrived!), rest = queue.filter(c => !c.arrived).sort(byNeed), order = [...fresh, ...rest]
  const open = order.find(c => c.id === picked) ?? order[0]
  const newest = fresh[0]?.id
  // Work that has just come in is opened at once, unless the officer is already busy with something they chose.
  useEffect(() => { if (newest) setPicked(newest) }, [newest])
  const pick = (id: CaseId) => { setPicked(id); setReading(true); setDone(''); top() }
  const finish = (m: string) => { const i = order.findIndex(c => c.id === open?.id); setPicked(order[i + 1]?.id); setReading(false); setDone(m); top() }
  const step = (n: number) => { const i = order.findIndex(c => c.id === open?.id), to = order[i + n]; if (to) { setPicked(to.id); setTimeout(() => document.querySelector(`[data-queue="${to.id}"]`)?.scrollIntoView({ block: 'nearest' })) } }
  const kind = (c: Application) => c.stage === 'sent' ? t('Question', 'प्रश्न') : c.stage === 'resubmitted' ? t('Corrected', 'दुरुस्त') : directOf(c)?.kind === 'visit' ? t('Visit', 'भेट') : t('In progress', 'सुरू आहे')
  const tiles: [Show, string][] = [['all', t('Waiting', 'प्रलंबित')], ['question', t('Questions', 'प्रश्न')], ['corrected', t('Corrected', 'दुरुस्त केलेले')], ['soon', t('Needed in 7 days', '7 दिवसांत हवे')], ['late', t('Past 15 days', '15 दिवस उलटले')]]
  const row = (c: Application) => {
    const d = left(c), a = age(c)
    return (
      <li key={c.id}>
        <button type="button" data-queue={c.id} aria-current={c.id === open?.id ? 'true' : undefined} onClick={() => pick(c.id)}>
          <b>{c.ref}</b><span>{kind(c)}</span>
          <q>{(c.stage === 'sent' ? inWords(c.sent!.text) : inWords(c.remark.text, c.remark.reading)).text}</q>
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
          {s.testData && <p className="lead">{t('120 made-up applications for testing. None belongs to a real person.', 'चाचणीसाठी तयार केलेले 120 अर्ज. यातील एकही खऱ्या व्यक्तीचा नाही.')}</p>}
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

function Item({ c, done }: { c: Application; done: (m: string) => void }) {
  const { s, do: go } = useStore(), t = useT(), short = usePart()
  const [returning, setReturning] = useState(false)
  const days = age(c), need = left(c)
  const accept = () => {
    go({ t: 'accept', id: c.id })
    done(c.desk === 2 ? t(`${c.ref}: certificate issued`, `${c.ref}: प्रमाणपत्र दिले`) : t(`${c.ref}: passed to the ${ALL_DESKS[c.desk + 1].en}`, `${c.ref}: ${ALL_DESKS[c.desk + 1].mr} यांच्याकडे पाठवला`))
  }
  return (
    <article className="item stack">
      <header><h2>{c.ref}</h2><ReadIn of={c.remark.text} /><p>{c.proofType[s.lang]}{c.attached && <>: {short(c.attached)}</>}</p></header>
      <dl className="facts four">
        <div><dt>{t('Desk', 'कोणाकडे')}</dt><dd>{c.deskKnown ? deskName(c)[s.lang] : t('Not stated', 'सांगितलेले नाही')}</dd></div>
        {days !== undefined && <div><dt>{t('Applied', 'अर्ज करून')}</dt><dd className={days > NOTIFIED_DAYS ? 'urgent' : ''}>{t(`${days} ${days === 1 ? 'day' : 'days'} ago`, `${days} दिवस`)}</dd></div>}
        {need !== undefined && <div><dt>{t('Needed', 'कधी हवे')}</dt><dd className={need <= 7 ? 'urgent' : ''}>{need < 0 ? t('Date passed', 'तारीख उलटली') : t(`in ${need} ${need === 1 ? 'day' : 'days'}`, `${need} दिवसांत`)}</dd></div>}
        {c.needFor && <div><dt>{t('For', 'यासाठी')}</dt><dd>{short(c.needFor)}</dd></div>}
      </dl>
      <Officer text={c.remark} toggle={false} />
      <Sent id={c.id} />
      {c.reply && <Officer text={c.reply.text} kind="reply" at={c.reply.at} />}
      {c.stage === 'sent' && (
        <ReplyForm key={c.id} c={c} title={t('Your reply', 'तुमचे उत्तर')} button={t('Send the reply', 'उत्तर पाठवा')}
          send={r => { go({ t: 'answer', id: c.id, ...r }); done(t(`${c.ref}: reply sent`, `${c.ref}: उत्तर पाठवले`)) }} />
      )}
      {c.stage !== 'sent' && (
        <>
          {c.stage === 'resubmitted' && <section><h2>{t('What the applicant sent', 'अर्जदाराने काय पाठवले')}</h2>{isTest(c.id) && !c.fix ? <p>{t('A new copy. Test applications carry no real file.', 'नवीन प्रत. चाचणी अर्जांना खरी फाइल जोडलेली नसते.')}</p> : <FileView c={c} />}</section>}
          {returning
            ? <ReplyForm c={c} title={t('New remark for the applicant', 'अर्जदारासाठी नवीन शेरा')} button={t('Return the application', 'अर्ज परत पाठवा')} cancel={() => setReturning(false)}
                send={r => { go({ t: 'sendBack', id: c.id, remark: r.text, direct: r.direct }); done(t(`${c.ref}: returned to the applicant`, `${c.ref}: अर्जदाराकडे परत पाठवला`)) }} />
            : <div className="actions">
                <Btn id="accept" onClick={accept}>{c.desk === 2 ? t('Approve and issue the certificate', 'मंजूर करा आणि प्रमाणपत्र द्या') : t(`Accept and pass to the ${ALL_DESKS[c.desk + 1].en}`, `स्वीकारा आणि ${ALL_DESKS[c.desk + 1].mr} यांच्याकडे पाठवा`)}</Btn>
                <Btn kind="plain" id="return-again" onClick={() => setReturning(true)}>{t('Return it again', 'पुन्हा परत पाठवा')}</Btn>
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
function ReplyForm({ c, title, button, send, cancel }: { c: Application; title: string; button: string; send: (r: Reply) => void; cancel?: () => void }) {
  const { s } = useStore(), t = useT(), inWords = useRead()
  const start = c.stage === 'sent' && !c.earlier.length ? c.scriptedReply : undefined // example applications only
  const [choice, setChoice] = useState<Pick | 'own' | `before-${number}` | undefined>(start ? 'own' : undefined)
  const [detail, setDetail] = useState(''), [own, setOwn] = useState(start?.text ?? ''), box = useRef<HTMLElement>(null)
  useEffect(() => setDetail(''), [choice])
  const known = CHECKLIST[c.field]?.items ?? []
  const before = useMemo(() => reportsOf(s).find(r => r.key === phrase(c.remark.text)), [s, c.remark.text])
  const names: Record<Pick, string> = {
    readable: t('The same document, a copy that can be read', 'तेच कागदपत्र, वाचता येईल अशी प्रत'), full: t('The same document, showing the full page', 'तेच कागदपत्र, पूर्ण पान दिसेल असे'),
    signed: t('The same self-declaration, signed', 'तेच स्वघोषणापत्र, सही करून'), document: t('A different or extra document', 'वेगळे किंवा आणखी एक कागदपत्र'),
    entry: t('A correction to an entry in the form', 'अर्जातील एका नोंदीची दुरुस्ती'), visit: t('A visit to the office', 'कार्यालयात भेट'), wait: t('Nothing. The office will handle it', 'काहीही नाही. कार्यालय पाहून घेईल'),
  }
  const ask: Partial<Record<string, string>> = {
    document: t('Exact name of the document', 'कागदपत्राचे नेमके नाव'), entry: t('Which entry, and what is wrong with it?', 'कोणती नोंद आणि त्यात काय चूक आहे?'),
    visit: t('What should the applicant bring?', 'अर्जदाराने काय आणावे?'), wait: t('What the office is doing', 'कार्यालय काय करत आहे'),
  }
  const d = detail.trim(), named: L = known.find(k => k.en === d || k.mr === d) ?? both(d), needs = !!choice && !!ask[choice]
  const out: Reply | undefined = !choice || (needs && !d) ? undefined
    : choice === 'own' ? (own.trim() ? { text: start && own.trim() === start.text ? start : asOfficerText(own) } : undefined)
    : choice.startsWith('before-') ? before?.answers[Number(choice.slice(7))]?.reply
    : reply(choice as Pick, named, s.lang === 'mr')
  const seen = out && !out.direct ? decide({ officer: out.text, service: c.service, field: c.field, rules: s.rules, today: TODAY }) : undefined
  // The applicant's page title, worked out by the same code that will show it.
  const step = out && nextStep({ ...c, stage: 'replied', reply: { ...out, at: '' } }, seen, t), score = choice === 'own' ? clarity(own) : undefined
  const points: [boolean, string][] = score ? [[score.which, t('Names the paper or entry', 'कागद किंवा नोंद सांगते')], [score.wrong, t('Says what is wrong with it', 'काय चूक आहे ते सांगते')], [score.todo, t('Says what to do', 'काय करायचे ते सांगते')]] : []
  const vague = seen?.kind === 'ask' || seen?.kind === 'withheld'
  return (
    <section className="reply-form" ref={box} onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && out) send(out) }}>
      <div className="write-side">
        <fieldset>
          <legend>{title}</legend>
          {before && before.answers.length > 0 && c.stage === 'sent' && (
            <div className="before">
              <p>{t(`This remark has been answered ${before.answered} ${before.answered === 1 ? 'time' : 'times'}`, `या शेऱ्याला आतापर्यंत ${before.answered} वेळा उत्तर दिले आहे`)}</p>
              {before.answers.slice(0, 3).map((a, i) => <label key={a.text} className="tick"><input type="radio" name="reply" id={`r-before-${i}`} checked={choice === `before-${i}`} onChange={() => setChoice(`before-${i}`)} /><span>{s.readIn ? inWords(a.text, a.reply.text.reading).text : s.lang === 'mr' ? a.reply.text.reading.mr || a.reply.text.text : a.text} <small>{t(`${a.n} of ${before.answered}`, `${before.answered} पैकी ${a.n}`)}</small></span></label>)}
            </div>
          )}
          <p>{t('What does the applicant need to send or do?', 'अर्जदाराने काय पाठवायचे किंवा करायचे आहे?')}</p>
          {[...picksFor(c.field).map(k => [k, names[k]] as const), ['own', t('Write it in my own words', 'माझ्या शब्दांत लिहितो')] as const].map(([k, label]) => <label key={k} className="tick"><input type="radio" name="reply" id={`r-${k}`} checked={choice === k} onChange={() => setChoice(k)} />{label}</label>)}
        </fieldset>
        {needs && (
          <div className="fix">
            <label htmlFor="r-detail">{ask[choice!]}</label>
            <input id="r-detail" maxLength={120} value={detail} onChange={e => setDetail(e.target.value)} list={choice === 'document' && known.length ? 'known' : undefined} />
            {choice === 'document' && known.length > 0 && <datalist id="known">{known.map(k => <option key={k.en} value={k[s.lang]} />)}</datalist>}
          </div>
        )}
        {choice === 'own' && (
          <div className="fix">
            <label htmlFor="r-words">{t('Your words to the applicant', 'अर्जदारासाठी तुमचे शब्द')}</label>
            <textarea id="r-words" rows={3} maxLength={600} value={own} onChange={e => setOwn(e.target.value)} />
            <ul className="ticks points" id="points">{points.map(([ok, l]) => <li key={l} className={ok ? 'pass' : 'todo'}>{l}<span className="hide">: {ok ? t('yes', 'हो') : t('not yet', 'अजून नाही')}</span></li>)}</ul>
          </div>
        )}
        <div className="actions">
          <Btn id="send-reply" disabled={!out} onClick={() => out && send(out)}>{button}</Btn>
          {cancel && <Btn kind="plain" onClick={cancel}>{t('Cancel', 'रद्द करा')}</Btn>}
        </div>
      </div>
      <aside className={`mirror ${out ? '' : 'blank'}`} aria-live="polite">
        <small>{t('What the applicant will see', 'अर्जदाराला असे दिसेल')}</small>
        {out && step ? (vague
          ? <div id="vague"><strong>{t('They will have to ask again', 'त्यांना पुन्हा विचारावे लागेल')}</strong><p>{seen!.kind === 'ask' ? seen!.missing[s.lang] : t('No approved instruction matches it.', 'याच्याशी जुळणारी मंजूर सूचना नाही.')}</p><p className="fine">{t('You can still send it. Picking one of the listed lines is clearer.', 'आहे तसेही पाठवता येईल. यादीतील पर्याय निवडल्यास अधिक स्पष्ट होईल.')}</p></div>
          : <div id="clear"><strong>{step.title}</strong>{step.more && <p>{step.more}</p>}<p className="fine">“{out.text.text}”</p></div>)
          : <p className="fine">{t('Pick or write a reply to see it here.', 'उत्तर निवडा किंवा लिहा. ते इथे दिसेल.')}</p>}
      </aside>
    </section>
  )
}
