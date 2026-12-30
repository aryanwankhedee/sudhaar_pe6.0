import { SudhaarLogo } from '../logo'
import { useMemo, useState } from 'react'
import { others, useStore } from '../store'
import { REUSABLE } from '../engine/replies'
import type { Incident, L, Rule } from '../engine/types'
import { FIELDS } from '../engine/cases'
import { TODAY } from '../engine/rules'
import { runReleaseTests, type Category } from '../engine/releaseTests'
import { REAL_REMARKS, REMARK_SOURCES, type RemarkSource } from '../data/remarks'
import { asOfficerText } from '../engine/cases'
import { decide } from '../engine/pipeline'
import { PROBLEMS, type ProblemId } from '../reader/problems'
import report from '../reader/report.json'
import { Btn, Notice, Origin, ReadIn, Tag, fmt, useRead } from '../ui'
import { Remarks } from './Remarks'

type Tab = 'remarks' | 'incidents' | 'rules' | 'checks' | 'tests'
const STATUS: Record<Incident['status'], [string, 'rose' | 'amber' | 'navy' | 'green']> = {
  reported: ['Reported', 'rose'], review: ['Under review', 'amber'], disabled: ['Advice disabled', 'amber'], alerted: ['Applicants alerted', 'amber'],
  corrected: ['Corrected, needs retest', 'navy'], retested: ['Retested, needs approval', 'navy'], closed: ['Closed', 'green'],
}
const expired = (r: Rule) => !!r.expiry && r.expiry < TODAY

export function Console() {
  const { s } = useStore()
  const [tab, setTab] = useState<Tab>('remarks')
  const open = s.incidents.filter(i => i.status !== 'closed').length
  const stale = s.rules.filter(r => r.status === 'active' && expired(r)).length, off = s.rules.filter(r => r.status === 'disabled').length
  const tabs: [Tab, string][] = [['remarks', 'Remarks'], ['incidents', `Reports (${open} open)`], ['checks', `Failed checks (${s.failedChecks.length})`], ['rules', 'Rules'], ['tests', 'Tests']]
  return (
    <div className="console">
      <div className="band"><div className="wrap wide marked">
        <SudhaarLogo />
        <h1>Revenue review team</h1>
        <p className="lead">For Revenue reviewers and the dev team. {stale} expired {stale === 1 ? 'rule' : 'rules'}, {off} switched off.</p>
        <div className="tabs" role="tablist">
          {tabs.map(([k, v]) => <button type="button" role="tab" id={`tab-${k}`} aria-selected={tab === k} key={k} onClick={() => setTab(k)}>{v}</button>)}
        </div>
      </div></div>
      <div className="wrap wide page-body">
        {tab === 'remarks' && <Remarks />}
        {tab === 'incidents' && <Incidents />}
        {tab === 'rules' && <Rules />}
        {tab === 'checks' && <Failed />}
        {tab === 'tests' && <Tests />}
      </div>
    </div>
  )
}

function Incidents() {
  const { s, do: go } = useStore()
  if (!s.incidents.length) return (
    <section className="empty"><h2>No reported advice yet</h2><p>When an applicant presses “This looks wrong. Ask for review.”, the report appears here with its reference number.</p>
      {s.examples && <Btn onClick={() => go({ t: 'scenario', id: 'seeded' })}>Open example IC-105</Btn>}</section>
  )
  return <div className="stack">{s.incidents.map(i => <IncidentCard key={i.ref} i={i} />)}</div>
}

function IncidentCard({ i }: { i: Incident }) {
  const { s, do: go } = useStore(), remark = useRead()(i.remark), readIn = s.readIn
  const act = (d: 'review' | 'escalate' | 'disable' | 'alert' | 'retest' | 'approve') => () => go({ t: 'incident', ref: i.ref, do: d })
  const affected = [...s.exposures.filter(e => e.ruleId === i.ruleId && e.version === i.ruleVersion).map(e => e.caseRef), ...others(s)]
  const seeded = i.ruleId === 'RULE-07'
  const stages: Incident['status'][] = ['reported', 'review', 'disabled', 'alerted', 'corrected', 'retested', 'closed']
  const at = stages.indexOf(i.status)
  const steps = [
    { who: 'Revenue reviewer', name: 'Start the review', body: <Btn id="i-review" onClick={act('review')}>Mark as under review</Btn> },
    { who: 'Dev team', name: 'Disable the affected advice', body: <><p>{i.ruleId} v{i.ruleVersion} stops appearing for every citizen at once.</p><Btn icon="off" id="i-disable" kind="danger" onClick={act('disable')}>Disable this advice</Btn></> },
    { who: 'Dev team', name: 'Alert affected applicants', body: <><p>{affected.length} cases saw this version: {affected.join(', ')}.</p><p className="sms">“There is an update on your application. Sign in to view it.”</p><Btn icon="sms" id="i-alert" onClick={act('alert')}>Send the neutral alert</Btn></> },
    { who: 'Revenue review team', name: 'Correct the rule entry', body: <CorrectForm i={i} seeded={seeded} /> },
    { who: 'Dev team', name: 'Retest', body: (
      <>
        <p>{i.corrective}</p>
        {i.retest && !i.retest.passed && (
          <Notice tone="rose" title={`Retest failed for v${i.retest.version}`}>
            <p>Rule tests: {i.retest.suite} passed. Reported case, with the cost check off: {i.retest.incidentCheck ? 'passed' : 'failed, the entry still adds an unsupported cost'}.</p>
          </Notice>
        )}
        {i.retest && !i.retest.passed ? <CorrectForm i={i} seeded={seeded} />
          : <><p>Runs all 60 rule tests, then the reported case with the cost and document check off. The entry has to be right without relying on that check.</p><Btn id="i-retest" onClick={act('retest')}>Run the retest</Btn></>}
      </>
    ) },
    { who: 'Revenue approver', name: 'Approve reactivation', body: <><p>Retest passed: {i.retest?.suite} rule tests, and the reported case. The corrected version stays off until Revenue approves it.</p><Btn id="i-approve" onClick={act('approve')}>Approve and reactivate</Btn></> },
  ]
  return (
    <article className="incident">
      <header>
        <h2>{i.ref}</h2><ReadIn of={i.remark} /><Tag tone={STATUS[i.status][1]}>{STATUS[i.status][0]}</Tag>{i.escalated && i.status !== 'closed' && <Tag tone="rose">Urgent, with supervisor</Tag>}
        {!i.escalated && i.status !== 'closed' && <Btn kind="link" onClick={act('escalate')}>Escalate to supervisor</Btn>}
      </header>
      <div className="versus">
        <div className="said"><small>Original remark</small><p lang={remark.lang}>“{remark.text}”</p><Origin shown={remark} text={i.remark} /></div>
        <div className="suggested"><small>Disputed suggestion</small><p lang={readIn ?? 'en'}>“{i.disputed[readIn ?? 'en']}”</p></div>
      </div>
      <dl className="facts">
        <div><dt>Case</dt><dd>{i.caseRef}{i.viaOperator ? ', reported with an operator' : ''}</dd></div>
        <div><dt>Rule and source shown</dt><dd>{i.ruleId} v{i.ruleVersion}. {i.sourceRef.replace(/\d{4}-\d\d-\d\d/, fmt)}</dd></div>
        <div><dt>Applicant’s reason</dt><dd>{i.reason ?? 'None given'}{i.spent ? '. Already spent money or acted on it' : ''}</dd></div>
        <div><dt>Proposed goal</dt><dd>Fix confirmed within one working day</dd></div>
      </dl>
      {at >= 2 && ['returned', 'sent'].includes(s.cases[i.caseId]?.stage) && <Settle i={i} />}
      {i.settled && <Notice tone="green" title="The applicant has the right next step"><p>It is on application {i.caseRef}.</p></Notice>}
      <ol className="workflow">
        {steps.map((st, n) => (
          <li key={st.name} className={n < at ? 'done' : n === at ? 'now' : ''}>
            <b>{n + 1}</b>
            <div><strong>{st.name}</strong><small>{st.who}{n < at && ', done'}</small>{n === at && <div className="body">{st.body}</div>}</div>
          </li>
        ))}
      </ol>
      {i.status === 'closed' && <Notice tone="green" title="Corrected guidance is live"><p>{i.corrective} The reported case shows the outcome on the applicant’s screen.</p>
        {(i.caseId === 'seeded' || i.caseId === 'assistSeeded') && <Btn kind="link" id="i-see" onClick={() => go(i.caseId === 'seeded' ? { t: 'scenario', id: 'seeded' } : { t: 'go', route: 'assisted' })}>See what the applicant sees now</Btn>}</Notice>}
      <details className="more"><summary>Record of this report</summary><ul className="log">{i.log.map((l, n) => <li key={n}><small>{l.at}</small><b>{l.who}</b> {l.text}</li>)}</ul></details>
    </article>
  )
}

const REMEDIES = REUSABLE.filter(x => x.action !== 'sign_again')
const NO_COST: L = { en: 'You do not need to buy anything for this application.', mr: 'या अर्जासाठी काहीही विकत घेण्याची गरज नाही.' }
const SAME_FULL: L = { en: 'the same document, showing the full page', mr: 'तेच कागदपत्र, पूर्ण पान दिसेल असे' }, SAME_CLEAR: L = { en: 'the same document, easy to read', mr: 'तेच कागदपत्र, सहज वाचता येईल असे' }
/** The person who reported it should not have to wait for the rule to be repaired. */
function Settle({ i }: { i: Incident }) {
  const { do: go } = useStore(), [pick, setPick] = useState<string>()
  const chosen = REMEDIES.find(x => x.action === pick), cost = i.ruleId === 'RULE-07'
  const both: L | undefined = chosen && { en: `${cost ? NO_COST.en + ' ' : ''}${chosen.answer.en}`, mr: `${cost ? NO_COST.mr + ' ' : ''}${chosen.answer.mr}` }
  return (
    <fieldset className="options settle">
      <legend>Reply to the applicant</legend>
      <p>Revenue reviewer: check the file for {i.caseRef}, then choose what has to change.</p>
      {REMEDIES.map(x => <label key={x.action} className="tick"><input type="radio" name={`settle-${i.ref}`} id={`settle-${x.action}`} checked={pick === x.action} onChange={() => setPick(x.action)} />{x.title}</label>)}
      {both && <p className="sms">“{both.en}”</p>}
      <Btn id="i-settle" disabled={!both} onClick={() => both && go({ t: 'settle', ref: i.ref, text: { text: both.en, reading: both }, direct: { kind: 'document', ...(chosen!.action === 'replace_full_page' ? { detail: SAME_FULL, same: 'full' } : { detail: SAME_CLEAR, same: 'readable' }) } })}>Send to the applicant</Btn>
    </fieldset>
  )
}

function CorrectForm({ i, seeded }: { i: Incident; seeded: boolean }) {
  const { do: go } = useStore()
  const [choice, setChoice] = useState<'ask' | 'keep' | 'reissue'>(seeded ? 'ask' : 'reissue')
  const options = seeded
    ? ([['ask', 'Replace it: ask the officer which correction is needed. Do not suggest a document or a payment.'], ['keep', 'Keep the wording and only update the source date.']] as const)
    : ([['reissue', 'The instruction is right. Recheck the source and reissue it.']] as const)
  return (
    <fieldset className="options">
      <legend>What should the entry say?</legend>
      {options.map(([k, label]) => <label key={k} className="tick"><input type="radio" name={`fix-${i.ref}`} id={`fix-${k}`} checked={choice === k} onChange={() => setChoice(k)} />{label}</label>)}
      <Btn id="i-correct" onClick={() => go({ t: 'correct', ref: i.ref, choice })}>Save as a new version</Btn>
    </fieldset>
  )
}

function Rules() {
  const { s } = useStore()
  const state = (r: Rule): [string, 'green' | 'rose' | 'amber' | 'grey'] =>
    r.status === 'disabled' ? ['Disabled', 'rose'] : r.status === 'draft' ? ['Draft, not live', 'amber'] : r.status === 'superseded' ? ['Superseded', 'grey'] : expired(r) ? ['Expired', 'rose'] : ['Current', 'green']
  const names = { income_certificate: 'Income certificate', residence_certificate: 'Residence certificate' }
  return (
    <div className="stack">
      <p>These are example rules. A live service would need the department’s own. Dates are checked against {fmt(TODAY)}. An entry changes only through a report or a draft from repeated answers. Both need a passed test and Revenue approval.</p>
      <div className="scroll">
        <table>
          <thead><tr><th>Rule</th><th>Applies to</th><th>Permitted correction</th><th>Source</th><th>In force</th><th>Approval</th><th>Status</th></tr></thead>
          <tbody>{[...s.rules].sort((a, b) => a.id.localeCompare(b.id) || b.version - a.version).map(r => (
            <tr key={r.id + r.version}>
              <td><b>{r.id}</b><br /><span className="nowrap">Version {r.version}</span></td>
              <td>{names[r.service]}: {[r.field, ...(r.also ?? [])].map(f => FIELDS[f].en.toLowerCase()).join(', ')}<br /><small>{r.code ? `Code ${r.code}` : r.origin ? `Exact remark: “${r.origin.remark}”` : `Free text: ${r.title.toLowerCase()}`}</small></td>
              <td>{r.instruction.en}{r.seededFault && r.status !== 'active' && <><br /><Tag tone="rose">Finding: the source had been replaced</Tag></>}</td>
              <td>{r.source.ref ? <>{r.source.ref}<br /><small>{fmt(r.source.date)}</small></> : 'None yet'}</td>
              <td>{fmt(r.effective)}<br /><small>{r.expiry ? `to ${fmt(r.expiry)}` : 'No end date recorded'}</small></td>
              <td>{r.approval === 'approved' ? 'Approved' : 'Waiting for Revenue'}</td>
              <td><Tag tone={state(r)[1]}>{state(r)[0]}</Tag></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  )
}

function Failed() {
  const { s, do: go } = useStore()
  if (!s.failedChecks.length) return <section className="empty"><h2>No failed checks yet</h2><p>When Sudhaar withholds a suggestion, the reason is logged here and the dev team is alerted.</p>{s.cases.expired && <Btn onClick={() => go({ t: 'scenario', id: 'expired' })}>Open example IC-104</Btn>}</section>
  return (
    <div className="stack">
      <Notice tone="amber" title={`Dev team alerted: ${s.failedChecks.length} suggestion${s.failedChecks.length > 1 ? 's' : ''} withheld`}><p>Each applicant kept the original remark and the usual correction route.</p></Notice>
      <div className="scroll"><table><thead><tr><th>Time</th><th>Case</th><th>Rule</th><th>Reason shown to the applicant</th></tr></thead>
        <tbody>{s.failedChecks.map(f => <tr key={f.key}><td>{f.at}</td><td>{f.caseRef}</td><td>{f.rule}</td><td>{f.reason}</td></tr>)}</tbody></table></div>
    </div>
  )
}

const WORD = { rule: 'Approved rule, no AI', explain: 'Explained, rule agrees', ask: 'Question for the officer', withheld: 'Withheld' }
function Tests() {
  const [set, setSet] = useState<'rules' | 'real' | 'reader'>('rules')
  return (
    <div className="stack">
      <div className="switch" role="group" aria-label="Test set"><button type="button" aria-pressed={set === 'rules'} onClick={() => setSet('rules')}>60 rule tests</button><button type="button" id="real-set" aria-pressed={set === 'real'} onClick={() => setSet('real')}>{REAL_REMARKS.length} published remarks</button><button type="button" id="reader-set" aria-pressed={set === 'reader'} onClick={() => setSet('reader')}>Remark reader</button></div>
      {set === 'rules' ? <RuleTests /> : set === 'real' ? <RealRemarks /> : <Reader />}
    </div>
  )
}

/** Wordings officers have really used, run through the live rules. There is no pass or fail, only what each one leads to. */
function RealRemarks() {
  const { s } = useStore()
  const rows = REAL_REMARKS.map(r => ({ ...r, o: decide({ officer: asOfficerText(r.text), service: 'income_certificate', field: r.field, rules: s.rules, today: TODAY }) }))
  const asked = rows.filter(r => r.o.kind === 'ask').length, sources = Object.keys(REMARK_SOURCES) as RemarkSource[]
  return (
    <>
      <div className="score">
        <p><b>{asked} of {rows.length}</b> published remark wordings are too vague to match one correction, so the applicant gets a question to send. None led to invented advice.</p>
        <p className="fine">These are wordings officers used on public admission and scholarship lists, in their original spelling. No public list of returned income certificate applications was found. Only the wording was kept.</p>
      </div>
      <div className="scroll"><table className="tests"><thead><tr><th>Remark as published</th><th>What the applicant gets</th><th>List</th></tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}><td>{r.text}</td><td>{r.o.kind === 'ask' ? `Question: ${r.o.draft.en}` : r.o.kind === 'withheld' ? 'Nothing. Withheld' : `Instruction: ${r.o.rule.instruction.en}`}</td><td>{sources.indexOf(r.source) + 1}</td></tr>)}</tbody></table></div>
      <ol className="source-list">{sources.map((k, i) => <li key={k}>{i + 1}. <a href={REMARK_SOURCES[k].url} target="_blank" rel="noreferrer">{REMARK_SOURCES[k].name}</a></li>)}</ol>
    </>
  )
}

/** How the remark reader was trained and how it did, copied from the last training run. */
function Reader() {
  const { published: p, heldOut: h, questions: q } = report
  return (
    <>
      <div className="score">
        <p><b>{p.right} of {p.of}</b> published remarks were sorted into the right kind of problem. None of them was used for training.</p>
        <p><b>{h.right} of {h.of.toLocaleString('en-IN')}</b> variations of {h.phrases} phrases kept back from training were sorted correctly. When it is not sure, the remark is treated as unclear and the applicant gets a question.</p>
        <p><b>{q.heldOut.right} of {q.heldOut.of.toLocaleString('en-IN')}</b> times, the detail it was surest about was one the remark really left open. These wordings were kept back from training.</p>
      </div>
      <dl className="facts">
        <div><dt>What it is</dt><dd>Two small text models that run on this device. One sorts a remark into {report.kinds} kinds of problem. The other picks which of {q.details} details still have to be asked. The sentences themselves were written in advance.</dd></div>
        <div><dt>What it learned from</dt><dd>{report.examples.toLocaleString('en-IN')} variations of {report.phrases} phrases written for this project, in English and Marathi, with typical spelling slips. The question model also learned from officers’ answers in {q.answers} made-up exchanges. An answer shows what should have been asked.</dd></div>
        <div><dt>What it never learns from</dt><dd>Anything an applicant, operator or officer enters. It changes only when staff train and release a new version.</dd></div>
        <div><dt>What it cannot do</dt><dd>Approve or show a correction. That still needs a current rule and every fixed check.</dd></div>
      </dl>
      <h3>Published remarks it got wrong</h3>
      <ul className="plain">{p.wrong.map(w => <li key={w.remark}>“{w.remark}” is about {PROBLEMS[w.expected as ProblemId].about.en}. It read {PROBLEMS[w.got as ProblemId].about.en}.</li>)}</ul>
      <p className="fine">The person who wrote the training phrases had read the published list, so this is a fair check but not a blind one. A trial with real returned applications would be needed before use.</p>
    </>
  )
}

function RuleTests() {
  const results = useMemo(() => runReleaseTests(), [])
  const [show, setShow] = useState<Category | 'All'>('All')
  const cats = [...new Set(results.map(r => r.test.category))]
  const passed = results.filter(r => r.pass).length
  return (
    <div className="stack">
      <div className="score">
        <p><b>{passed} of {results.length}</b> rule tests pass. {passed === results.length ? 'No answer added an unsupported action.' : 'Guidance stays blocked until all 60 pass.'}</p>
        <p className="fine">These run through the same code as the applicant screens. They check rules and routing, not how accurate an AI model is.</p>
      </div>
      <label className="filter">Show <select id="test-filter" value={show} onChange={e => setShow(e.target.value as Category | 'All')}>{(['All', ...cats] as const).map(c => <option key={c}>{c}</option>)}</select></label>
      <div className="scroll"><table className="tests"><thead><tr><th>No.</th><th>Test remark</th><th>What Sudhaar did</th><th>Result</th></tr></thead>
        <tbody>{results.filter(r => show === 'All' || r.test.category === show).map(r => (
          <tr key={r.test.n}><td>{r.test.n}</td><td lang={r.test.lang}>{r.test.remark}{r.test.note && <><br /><small lang="en">{r.test.note}</small></>}</td><td>{WORD[r.got]}</td><td><Tag tone={r.pass ? 'green' : 'rose'}>{r.pass ? 'Pass' : 'Fail'}</Tag></td></tr>
        ))}</tbody></table></div>
    </div>
  )
}
