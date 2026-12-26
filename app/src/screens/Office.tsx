import { useEffect, useState } from 'react'
import { useStore, useT, withOffice } from '../store'
import type { Application, CaseId, Direct, L, OfficerText } from '../engine/types'
import { ALL_DESKS, NOTIFIED_DAYS, asOfficerText, daysBetween, deskName, directOf } from '../engine/cases'
import { decide } from '../engine/pipeline'
import { TODAY } from '../engine/rules'
import { CHECKLIST } from '../service'
import { Btn, Notice, Officer } from '../ui'
import { FileView, Sent } from '../flows'

const left = (c: Application) => c.needBy ? daysBetween(TODAY, c.needBy) : undefined

/** Questions and corrected applications waiting at the tehsil office, the most urgent first. */
export function Office() {
  const { s } = useStore(), t = useT()
  const queue = Object.values(s.cases).filter(withOffice).sort((a, b) => (a.needBy ?? '9').localeCompare(b.needBy ?? '9') || (a.applied ?? '9').localeCompare(b.applied ?? '9'))
  const [picked, setPicked] = useState<CaseId>()
  const open = queue.find(c => c.id === picked) ?? queue[0]
  const [done, setDone] = useState('')
  const kind = (c: Application) => c.stage === 'sent' ? t('Question', 'प्रश्न') : c.stage === 'resubmitted' ? t('Corrected', 'दुरुस्त केलेला') : directOf(c)?.kind === 'visit' ? t('Visit expected', 'भेट अपेक्षित') : t('With the office', 'कार्यालयाकडे')
  return (
    <div className="wrap page-body office">
      <div className="head">
        <h1>{t('Tehsil office', 'तहसील कार्यालय')}</h1>
        <p>{t('Questions from applicants and corrected applications. The nearest needed-by date comes first.', 'अर्जदारांचे प्रश्न आणि दुरुस्त केलेले अर्ज. ज्यांना लवकर हवे आहे ते आधी.')}</p>
      </div>
      {done && <Notice tone="green" title={done} />}
      {!open ? (
        <section className="empty"><h2>{t('Nothing is waiting', 'काहीही प्रलंबित नाही')}</h2><p>{t('When an applicant asks a question or resubmits a correction, it appears here with their application.', 'अर्जदाराने प्रश्न विचारला किंवा दुरुस्त अर्ज सादर केला की तो इथे दिसेल.')}</p></section>
      ) : (
        <div className="desk">
          <ul className="queue" aria-label={t('Waiting', 'प्रलंबित')}>
            {queue.map(c => {
              const d = left(c)
              return (
                <li key={c.id}>
                  <button type="button" data-queue={c.id} aria-current={c.id === open.id ? 'true' : undefined} onClick={() => { setPicked(c.id); setDone('') }}>
                    <b>{c.ref}</b><span>{kind(c)}</span>
                    <small>{c.proofType[s.lang]}{d !== undefined && <>. <em className={d <= 7 ? 'urgent' : ''}>{d < 0 ? t('Date passed', 'तारीख उलटली') : t(`Needed in ${d} ${d === 1 ? 'day' : 'days'}`, `${d} दिवसांत हवे`)}</em></>}</small>
                  </button>
                </li>
              )
            })}
          </ul>
          <Item key={open.id + open.stage + open.desk} c={open} done={setDone} />
        </div>
      )}
    </div>
  )
}

function Item({ c, done }: { c: Application; done: (m: string) => void }) {
  const { s, do: go } = useStore(), t = useT()
  const [returning, setReturning] = useState(false)
  const age = c.applied ? daysBetween(c.applied, TODAY) : undefined
  const example = c.stage === 'sent' && !c.earlier.length ? c.scriptedReply : undefined
  const accept = () => {
    go({ t: 'accept', id: c.id })
    done(c.desk === 2 ? t(`${c.ref}: certificate issued`, `${c.ref}: प्रमाणपत्र दिले`) : t(`${c.ref}: passed to the ${ALL_DESKS[c.desk + 1].en}`, `${c.ref}: ${ALL_DESKS[c.desk + 1].mr} यांच्याकडे पाठवला`))
  }
  return (
    <article className="item stack">
      <dl className="facts">
        <div><dt>{t('Application', 'अर्ज')}</dt><dd>{c.ref}</dd></div>
        <div><dt>{t('Desk', 'कोणाकडे')}</dt><dd>{c.deskKnown ? deskName(c)[s.lang] : t('Not stated by the applicant', 'अर्जदाराने सांगितलेले नाही')}</dd></div>
        {age !== undefined && <div><dt>{t('Since the application', 'अर्ज करून')}</dt><dd className={age > NOTIFIED_DAYS ? 'urgent' : ''}>{t(`${age} days`, `${age} दिवस`)}</dd></div>}
        {(c.needBy || c.needFor) && <div><dt>{t('Needed', 'कधी आणि कशासाठी')}</dt><dd>{[c.needBy && t(`in ${left(c)} days`, `${left(c)} दिवसांत`), c.needFor].filter(Boolean).join(', ')}</dd></div>}
      </dl>
      <Officer text={c.remark} />
      <Sent id={c.id} />
      {c.reply && <Officer text={c.reply.text} kind="reply" at={c.reply.at} />}
      {c.stage === 'sent' && (
        <ReplyForm key={c.id} c={c} start={example} title={t('Your reply', 'तुमचे उत्तर')} button={t('Send the reply', 'उत्तर पाठवा')}
          send={(text, direct) => { go({ t: 'answer', id: c.id, text, direct }); done(t(`${c.ref}: reply sent`, `${c.ref}: उत्तर पाठवले`)) }} />
      )}
      {c.stage !== 'sent' && (
        <>
          {c.stage === 'resubmitted' && <section><h2>{t('What the applicant sent', 'अर्जदाराने काय पाठवले')}</h2><FileView c={c} /></section>}
          {returning
            ? <ReplyForm c={c} title={t('New remark for the applicant', 'अर्जदारासाठी नवीन शेरा')} button={t('Return the application', 'अर्ज परत पाठवा')} cancel={() => setReturning(false)}
                send={(remark, direct) => { go({ t: 'sendBack', id: c.id, remark, direct }); done(t(`${c.ref}: returned to the applicant`, `${c.ref}: अर्जदाराकडे परत पाठवला`)) }} />
            : <div className="actions">
                <Btn id="accept" onClick={accept}>{c.desk === 2 ? t('Approve and issue the certificate', 'मंजूर करा आणि प्रमाणपत्र द्या') : t(`Accept and pass to the ${ALL_DESKS[c.desk + 1].en}`, `स्वीकारा आणि ${ALL_DESKS[c.desk + 1].mr} यांच्याकडे पाठवा`)}</Btn>
                <Btn kind="plain" id="return-again" onClick={() => setReturning(true)}>{t('Return it again', 'पुन्हा परत पाठवा')}</Btn>
              </div>}
        </>
      )}
    </article>
  )
}

type Choice = 'readable' | 'full' | 'document' | 'entry' | 'visit' | 'wait' | 'own'

/**
 * Picking a line here gives the applicant one exact next step. Free text is still allowed, and is read
 * the same way the applicant's screen will read it, so a vague remark is caught before it goes out.
 */
function ReplyForm({ c, start, title, button, send, cancel }: { c: Application; start?: OfficerText; title: string; button: string; send: (text: OfficerText, direct?: Direct) => void; cancel?: () => void }) {
  const { s } = useStore(), t = useT()
  const [choice, setChoice] = useState<Choice | undefined>(start ? 'own' : undefined)
  const [detail, setDetail] = useState(''), [own, setOwn] = useState(start?.text ?? '')
  useEffect(() => setDetail(''), [choice])
  const form = c.field === 'form_entry', known = CHECKLIST[c.field]?.items ?? []
  const options = ([
    !form && ['readable', t('The same document, a copy that can be read', 'तेच कागदपत्र, वाचता येईल अशी प्रत')],
    !form && ['full', t('The same document, showing the full page', 'तेच कागदपत्र, पूर्ण पान दिसेल असे')],
    ['document', t('A different or extra document', 'वेगळे किंवा आणखी एक कागदपत्र')],
    ['entry', t('A correction to an entry in the form', 'अर्जातील एका नोंदीची दुरुस्ती')],
    ['visit', t('A visit to the office', 'कार्यालयात भेट')],
    ['wait', t('Nothing. The office will handle it', 'काहीही नाही. कार्यालय पाहून घेईल')],
    ['own', t('Write it in my own words', 'माझ्या शब्दांत लिहितो')],
  ] as (false | [Choice, string])[]).filter(x => !!x)
  const ask: Partial<Record<Choice, string>> = {
    document: t('Exact name of the document', 'कागदपत्राचे नेमके नाव'), entry: t('Which entry, and what is wrong with it?', 'कोणती नोंद आणि त्यात काय चूक आहे?'),
    visit: t('What should the applicant bring?', 'अर्जदाराने काय आणावे?'), wait: t('What the office is doing', 'कार्यालय काय करत आहे'),
  }
  const d = detail.trim(), named = known.find(k => k.en === d || k.mr === d) ?? { en: d, mr: d }
  const line = (en: string, mr: string): OfficerText => ({ text: s.lang === 'mr' ? mr : en, reading: { en, mr } })
  const text: OfficerText | undefined = !choice ? undefined
    : choice === 'readable' ? line('Upload a readable copy of the same document.', 'त्याच कागदपत्राची वाचता येईल अशी स्पष्ट प्रत अपलोड करा.')
    : choice === 'full' ? line('Upload a copy that shows the full page of the same document.', 'त्याच कागदपत्राचे पूर्ण पान दिसेल अशी प्रत अपलोड करा.')
    : choice === 'own' ? (own.trim() ? (start && own.trim() === start.text ? start : asOfficerText(own)) : undefined)
    : !d ? undefined
    : choice === 'document' ? line(`Attach this document: ${named.en}.`, `हे कागदपत्र जोडा: ${named.mr}.`)
    : choice === 'entry' ? line(`Correct this entry in the form: ${d}.`, `अर्जातील ही नोंद दुरुस्त करा: ${d}.`)
    : choice === 'visit' ? line(`Visit the tehsil office and bring: ${d}.`, `तहसील कार्यालयात या आणि सोबत आणा: ${d}.`)
    : line(`You do not need to do anything. ${d}`, `तुम्हाला काहीही करायचे नाही. ${d}`)
  const direct: Direct | undefined = choice && ['document', 'entry', 'visit', 'wait'].includes(choice) ? { kind: choice as Direct['kind'], detail: named } : undefined
  const seen = choice === 'own' && text ? decide({ officer: text, service: c.service, field: c.field, rules: s.rules, today: TODAY }) : undefined
  const preview: L | undefined = seen && (seen.kind === 'rule' || seen.kind === 'explain') ? seen.rule.instruction : undefined
  return (
    <section className="reply-form">
      <fieldset>
        <legend>{title}</legend>
        <p>{t('What does the applicant need to send or do?', 'अर्जदाराने काय पाठवायचे किंवा करायचे आहे?')}</p>
        {options.map(([k, label]) => <label key={k} className="tick"><input type="radio" name="reply" id={`r-${k}`} checked={choice === k} onChange={() => setChoice(k)} />{label}</label>)}
      </fieldset>
      {choice && ask[choice] && (
        <div className="fix">
          <label htmlFor="r-detail">{ask[choice]}</label>
          <input id="r-detail" maxLength={120} value={detail} onChange={e => setDetail(e.target.value)} list={choice === 'document' && known.length ? 'known' : undefined} />
          {choice === 'document' && known.length > 0 && <datalist id="known">{known.map(k => <option key={k.en} value={k[s.lang]} />)}</datalist>}
        </div>
      )}
      {choice === 'own' && (
        <div className="fix">
          <label htmlFor="r-words">{t('Your words to the applicant', 'अर्जदारासाठी तुमचे शब्द')}</label>
          <textarea id="r-words" rows={3} maxLength={600} value={own} onChange={e => setOwn(e.target.value)} />
        </div>
      )}
      {seen && (preview
        ? <p className="follow" id="clear"><small>{t('The applicant will be told', 'अर्जदाराला असे दिसेल')}</small> {preview[s.lang]}</p>
        : <Notice tone="amber" title={t('This may not be clear to the applicant', 'हे अर्जदाराला स्पष्ट होणार नाही')}>
            <p id="vague">{seen.kind === 'ask' ? seen.missing[s.lang] : t('No approved instruction matches it.', 'याच्याशी जुळणारी मंजूर सूचना नाही.')} {t('Name the document or entry and say what is wrong with it, or pick a line above. You can still send it as it is.', 'कागदपत्राचे किंवा नोंदीचे नाव आणि त्यातील चूक लिहा किंवा वरील एक पर्याय निवडा. आहे तसेही पाठवता येईल.')}</p>
          </Notice>)}
      {text && choice !== 'own' && <p className="follow"><small>{t('The applicant will read', 'अर्जदाराला असे दिसेल')}</small> {text.text}</p>}
      <div className="actions">
        <Btn id="send-reply" disabled={!text} onClick={() => text && send(text, direct)}>{button}</Btn>
        {cancel && <Btn kind="plain" onClick={cancel}>{t('Cancel', 'रद्द करा')}</Btn>}
      </div>
    </section>
  )
}
