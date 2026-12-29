import { useEffect, useRef, type ReactNode } from 'react'
import { isReported, outcomeFor, useStore, useT } from '../store'
import type { Application, CaseId, Field } from '../engine/types'
import { FIELDS, deskName } from '../engine/cases'
import { Correction, Guidance, Issued, Question, Receipt } from '../flows'
import { inLang } from '../formValues'
import { FormEntries } from '../FormEntries'
import { Side, Status, useNav } from '../screens/Applicant'
import { HELPLINE } from '../service'
import { Btn, Notice, Officer, SudhaarPanel, Tag, Tracker, nextStep, usePart, useRead } from '../ui'
import { formOf } from './facts'

const PAPERS: Field[] = ['identity_proof', 'address_proof', 'income_proof', 'self_declaration']

/** Sudhaar, opened on the part of the file the officer sent back. Asking, reading the reply and correcting all happen here. */
function Help({ id }: { id: CaseId }) {
  const { s, do: go } = useStore(), t = useT(), show = useRead(), c = s.cases[id], nav = useNav(id), box = useRef<HTMLDivElement>(null), first = useRef(true)
  const o = outcomeFor(s, id), step = nextStep(c, o, t), back = () => go({ t: 'go', route: 'application' })
  // Moving between the steps keeps the applicant at this document instead of the top of the page.
  useEffect(() => {
    if (first.current) { first.current = false; if (s.route === 'application') return }
    if (s.sentNow) return // the confirmation is on screen; this place is shown once it is closed
    const later = setTimeout(() => box.current?.scrollIntoView({ block: 'start' }), 30)
    return () => clearTimeout(later)
  }, [s.route, c.stage, s.sentNow])
  const told = isReported(s, id, o)
  if (c.stage === 'resubmitted') return <div ref={box} className="help-here"><Receipt id={id} /></div>
  const main = s.route === 'application'
  const inner: ReactNode = s.route === 'ask' ? <Question key={id} id={id} nav={nav} once /> : s.route === 'correct' ? <Correction key={id} id={id} nav={nav} back={back} bare />
    : c.stage === 'sent' ? (
      <Notice tone="navy" title={t(`Your question is with the ${deskName(c).en}`, `तुमचा प्रश्न पाठवला आहे: ${deskName(c).mr}`)}>
        <p>“{show(c.sent!.text).text}”</p>
        <p>{t(`Reference Q-${c.ref.replace(/^IC-/, '')}. The reply will appear here. Your deadline has not changed.`, `संदर्भ Q-${c.ref.replace(/^IC-/, '')}. उत्तर इथेच दिसेल. तुमची मुदत बदललेली नाही.`)}</p>
        <p>{t(`No reply? Call ${HELPLINE}, or take a slip to the office.`, `उत्तर आले नाही? ${HELPLINE} वर फोन करा किंवा चिठ्ठी घेऊन कार्यालयात जा.`)}</p>
        <Btn kind="link" onClick={nav.usual}>{t('Continue through the usual process', 'नेहमीच्या प्रक्रियेने पुढे जा')}</Btn>
      </Notice>
    ) : <Guidance id={id} nav={nav} inline />
  return (
    <div ref={box} className="help-here">
      <SudhaarPanel title={main && !told ? step.title : undefined} more={main && !told && !(c.stage === 'returned' && o.kind === 'ask') ? step.more : undefined}>
        {!main && <button type="button" className="back" id="step-back" onClick={back}>{t('Back to the remark', 'शेऱ्याकडे परत')}</button>}
        {inner}
      </SudhaarPanel>
    </div>
  )
}

/** The officer's words on the flagged part, with Sudhaar's help under them. */
function Flagged({ id }: { id: CaseId }) {
  const { s } = useStore(), t = useT(), c = s.cases[id], o = outcomeFor(s, id)
  const quotes = o.kind === 'explain' && !o.bypassed && !directOfReply(c) ? o.quotes : []
  const compared = o.kind === 'explain' && o.bypassed && !c.reviewRef && s.route === 'application' // shown side by side instead
  const answered = !!c.reply && s.route !== 'ask' // the question page shows the reply itself
  return (
    <div className="flagged">
      {!compared && <Officer text={c.remark} quotes={c.reply ? [] : quotes} />}
      {c.reviewRef && c.reply && <Notice tone="green" title={t('The wrong suggestion was withdrawn', 'चुकीची सूचना मागे घेतली आहे')}><p>{t(`Review ${c.reviewRef}. Follow the officer’s words below.`, `तपासणी ${c.reviewRef}. खालील अधिकाऱ्याच्या शब्दांनुसार करा.`)}</p></Notice>}
      {answered && <Officer text={c.reply!.text} kind="reply" at={c.reply!.at} quotes={quotes} />}
      <Help id={id} />
    </div>
  )
}
const directOfReply = (c: Application) => !!c.reply?.direct

/** One application as the portal keeps it: what was filled in, what was attached, and where it is now. */
export function File({ id }: { id: CaseId }) {
  const { s } = useStore(), t = useT(), part = usePart(), c = s.cases[id], form = formOf(c)
  const open = c.returns > 0 && c.stage !== 'issued', entry = c.field === 'form_entry'
  const all = form ? [...PAPERS, ...(entry || PAPERS.includes(c.field) ? [] : [c.field])] : entry ? [] : [c.field]
  // The part that was sent back comes first, so nobody has to look for it.
  const papers = open ? [...all].sort((a, b) => Number(b === c.field) - Number(a === c.field)) : all
  const attached = (f: Field) => f === c.field ? (c.attached ?? form?.docs[f]) : form?.docs[f]
  const mark = c.stage === 'resubmitted' ? <Tag tone="navy">{t('Corrected', 'दुरुस्त केले')}</Tag> : <Tag tone="rose">{t('Sent back', 'परत आले')}</Tag>
  const step = nextStep(c, undefined, t)
  return (
    <>
      <div className="band"><div className="wrap">
        <h1>{t('Income certificate', 'उत्पन्न प्रमाणपत्र')}</h1>
        <p className="which-app">{t(`Application ${c.ref} to the Revenue Department`, `महसूल विभागाकडील अर्ज ${c.ref}`)} <Status c={c} /></p>
        <Tracker c={c} />
      </div></div>
      <div className="wrap page-body columns">
        <div className="stack">
          {c.stage === 'issued' && <Issued />}
          {!open && c.stage !== 'issued' && <Notice tone="green" title={step.title}><p>{step.more}</p>{c.receipt && <p className="fine">{t('Receipt number', 'पावती क्रमांक')}: {c.receipt}</p>}</Notice>}
          <div className="file-parts">
            {open && entry && <section className="part sent-back"><header><h2>{t('Details in the form', 'अर्जातील माहिती')}</h2>{mark}</header><Flagged id={id} /></section>}
            {papers.length > 0 && <h2>{t('Documents in this application', 'या अर्जातील कागदपत्रे')}</h2>}
            {papers.map(f => {
              const flagged = open && f === c.field, paper = attached(f)
              return (
                <section key={f} className={`part ${flagged ? 'sent-back' : ''}`} data-part={f}>
                  <header><h3>{FIELDS[f][s.lang]}</h3>{paper && <span className="paper">{part(inLang(paper, s.lang))}</span>}{flagged && mark}</header>
                  {flagged && <Flagged id={id} />}
                </section>
              )
            })}
          </div>
          {form && <FormEntries form={form} />}
        </div>
        <Side c={c} />
      </div>
    </>
  )
}
