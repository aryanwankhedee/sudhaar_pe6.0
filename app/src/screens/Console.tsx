import { useMemo, useState } from 'react'
import { OTHER_AFFECTED, useStore } from '../store'
import type { Incident, Rule } from '../engine/types'
import { DEMO_TODAY } from '../engine/rules'
import { runReleaseTests, type Category } from '../engine/releaseTests'
import { Btn, Icon, Notice, Tag, fmt } from '../ui'

type Tab = 'incidents' | 'rules' | 'checks' | 'tests'
const STATUS: Record<Incident['status'], [string, 'rose' | 'amber' | 'navy' | 'green']> = {
  reported: ['Reported', 'rose'], review: ['Under review', 'amber'], disabled: ['Advice disabled', 'amber'], alerted: ['Applicants alerted', 'amber'],
  corrected: ['Corrected, needs retest', 'navy'], retested: ['Retested, needs approval', 'navy'], closed: ['Closed', 'green'],
}
const expired = (r: Rule) => !!r.expiry && r.expiry < DEMO_TODAY

export function Console() {
  const { s } = useStore()
  const [tab, setTab] = useState<Tab>('incidents')
  const open = s.incidents.filter(i => i.status !== 'closed').length
  const figures: [string, number, Tab][] = [
    ['Reports awaiting action', open, 'incidents'],
    ['Failed rule checks', s.failedChecks.length, 'checks'],
    ['Expired rules', s.rules.filter(r => r.status === 'active' && expired(r)).length, 'rules'],
    ['Disabled advice', s.rules.filter(r => r.status === 'disabled').length, 'rules'],
  ]
  return (
    <div className="console">
      <div className="wrap page-body">
        <div className="head">
          <p>For authorised portal and Revenue staff.</p>
          <h1>Review console</h1>
        </div>
        <div className="figures">{figures.map(([k, v, to]) => <button type="button" key={k} onClick={() => setTab(to)}><b>{v}</b>{k}</button>)}</div>
        <div className="tabs" role="tablist">
          {([['incidents', 'Reported advice'], ['rules', 'Rule registry'], ['checks', 'Failed checks'], ['tests', 'Rule tests']] as [Tab, string][]).map(([k, v]) => (
            <button type="button" role="tab" id={`tab-${k}`} aria-selected={tab === k} key={k} onClick={() => setTab(k)}>{v}</button>
          ))}
        </div>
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
      <Btn onClick={() => go({ t: 'scenario', id: 'seeded' })}>Open application IC-105</Btn></section>
  )
  return <div className="stack">{s.incidents.map(i => <IncidentCard key={i.ref} i={i} />)}</div>
}

function IncidentCard({ i }: { i: Incident }) {
  const { s, do: go } = useStore()
  const act = (d: 'review' | 'escalate' | 'disable' | 'alert' | 'retest' | 'approve') => () => go({ t: 'incident', ref: i.ref, do: d })
  const affected = [...s.exposures.filter(e => e.ruleId === i.ruleId && e.version === i.ruleVersion).map(e => e.caseRef), ...OTHER_AFFECTED]
  const seeded = i.ruleId === 'RULE-07'
  const stages: Incident['status'][] = ['reported', 'review', 'disabled', 'alerted', 'corrected', 'retested', 'closed']
  const at = stages.indexOf(i.status)
  const steps = [
    { who: 'Revenue reviewer', name: 'Start the review', body: <Btn id="i-review" onClick={act('review')}>Mark as under review</Btn> },
    { who: 'Portal staff', name: 'Disable the affected advice', body: <><p>{i.ruleId} v{i.ruleVersion} stops appearing for every citizen at once.</p><Btn id="i-disable" kind="danger" onClick={act('disable')}>Disable this advice</Btn></> },
    { who: 'Portal staff', name: 'Alert affected applicants', body: <><p>{affected.length} cases saw this version: {affected.join(', ')}.</p><p className="sms">“There is an update on your application. Sign in to view it.”</p><Btn id="i-alert" onClick={act('alert')}>Send the neutral alert</Btn></> },
    { who: 'Revenue staff', name: 'Correct the rule entry', body: <CorrectForm i={i} seeded={seeded} /> },
    { who: 'Portal staff', name: 'Retest', body: (
      <>
        <p>{i.corrective}</p>
        {i.retest && !i.retest.passed && (
          <Notice tone="rose" icon="stop" title={`Retest failed for v${i.retest.version}`}>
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
        <h2>{i.ref}</h2><Tag tone={STATUS[i.status][1]}>{STATUS[i.status][0]}</Tag>{i.escalated && <Tag tone="rose">Urgent, with supervisor</Tag>}
        {!i.escalated && i.status !== 'closed' && <Btn kind="link" onClick={act('escalate')}>Escalate to supervisor</Btn>}
      </header>
      <div className="versus">
        <div className="said"><small>Original remark</small><p>“{i.remark}”</p></div>
        <div className="suggested"><small>Disputed suggestion</small><p>“{i.disputed.en}”</p></div>
      </div>
      <dl className="facts">
        <div><dt>Case</dt><dd>{i.caseRef}{i.viaOperator ? ', reported with an operator' : ''}</dd></div>
        <div><dt>Rule and source shown</dt><dd>{i.ruleId} v{i.ruleVersion}. {i.sourceRef}</dd></div>
        <div><dt>Applicant’s reason</dt><dd>{i.reason ?? 'None given'}{i.spent ? '. Already spent money or acted on it' : ''}</dd></div>
        <div><dt>Target</dt><dd>Fix confirmed within one working day</dd></div>
      </dl>
      <ol className="workflow">
        {steps.map((st, n) => (
          <li key={st.name} className={n < at ? 'done' : n === at ? 'now' : ''}>
            <b>{n < at ? <Icon n="check" /> : n + 1}</b>
            <div><strong>{st.name}</strong><small>{st.who}</small>{n === at && <div className="body">{st.body}</div>}</div>
          </li>
        ))}
      </ol>
      {i.status === 'closed' && <Notice tone="green" icon="check" title="Corrected guidance is live"><p>{i.corrective} The reported case shows the outcome on the applicant’s screen.</p>
        {(i.caseId === 'seeded' || i.caseId === 'assistSeeded') && <Btn kind="link" id="i-see" onClick={() => go(i.caseId === 'seeded' ? { t: 'scenario', id: 'seeded' } : { t: 'go', route: 'assisted' })}>See what the applicant sees now</Btn>}</Notice>}
      <details className="more"><summary>Record of this report</summary><ul className="log">{i.log.map((l, n) => <li key={n}><small>{l.at}</small><b>{l.who}</b> {l.text}</li>)}</ul></details>
    </article>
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
  const names = { income_certificate: 'Income certificate', residence_certificate: 'Residence certificate', income_proof: 'Income proof', address_proof: 'Address proof' }
  return (
    <div className="stack">
      <p>Dates are checked against {fmt(DEMO_TODAY)}. To change an entry, staff work through a report so that a retest and Revenue approval always come first.</p>
      <div className="scroll">
        <table>
          <thead><tr><th>Rule</th><th>Applies to</th><th>Permitted correction</th><th>Source</th><th>In force</th><th>Approval</th><th>Status</th></tr></thead>
          <tbody>{[...s.rules].sort((a, b) => a.id.localeCompare(b.id) || b.version - a.version).map(r => (
            <tr key={r.id + r.version}>
              <td><b>{r.id}</b><br />Version {r.version}</td>
              <td>{names[r.service]}, {names[r.field].toLowerCase()}<br /><small>{r.code ? `Code ${r.code}` : `Free text: ${r.title.toLowerCase()}`}</small></td>
              <td>{r.instruction.en}{r.seededFault && r.status !== 'active' && <><br /><Tag tone="rose">Finding: the source had been replaced</Tag></>}</td>
              <td>{r.source.ref}<br /><small>{fmt(r.source.date)}</small></td>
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
  if (!s.failedChecks.length) return <section className="empty"><h2>No failed checks yet</h2><p>When Sudhaar withholds a suggestion, the reason is logged here and the portal team is alerted.</p><Btn onClick={() => go({ t: 'scenario', id: 'expired' })}>Open the unverified-rule case</Btn></section>
  return (
    <div className="stack">
      <Notice tone="amber" icon="flag" title={`Portal team alerted: ${s.failedChecks.length} suggestion${s.failedChecks.length > 1 ? 's' : ''} withheld`}><p>Each applicant kept the original remark and the usual correction route.</p></Notice>
      <div className="scroll"><table><thead><tr><th>Time</th><th>Case</th><th>Rule</th><th>Reason shown to the applicant</th></tr></thead>
        <tbody>{s.failedChecks.map(f => <tr key={f.key}><td>{f.at}</td><td>{f.caseRef}</td><td>{f.rule}</td><td>{f.reason}</td></tr>)}</tbody></table></div>
    </div>
  )
}

const WORD = { rule: 'Approved rule, no AI', explain: 'Explained, rule agrees', ask: 'Question for the officer', withheld: 'Withheld' }
function Tests() {
  const results = useMemo(() => runReleaseTests(), [])
  const [show, setShow] = useState<Category | 'All'>('All')
  const cats = [...new Set(results.map(r => r.test.category))]
  const passed = results.filter(r => r.pass).length
  return (
    <div className="stack">
      <div className="score">
        <p><b>{passed} of {results.length}</b> rule tests pass. {passed === results.length ? 'No answer added an unsupported action.' : 'Guidance stays blocked until all 60 pass.'}</p>
        <div className="cells" aria-hidden="true">{results.map(r => <i key={r.test.n} className={r.pass ? '' : 'bad'} />)}</div>
        <p className="fine">These run through the same code as the applicant screens. They check rules and routing, not how accurate an AI model is.</p>
      </div>
      <div className="chips">{(['All', ...cats] as const).map(c => <button type="button" key={c} aria-pressed={show === c} onClick={() => setShow(c)}>{c}{c !== 'All' && ` (${results.filter(r => r.test.category === c).length})`}</button>)}</div>
      <div className="scroll"><table className="tests"><thead><tr><th>No.</th><th>Test remark</th><th>What Sudhaar did</th><th>Result</th></tr></thead>
        <tbody>{results.filter(r => show === 'All' || r.test.category === show).map(r => (
          <tr key={r.test.n}><td>{r.test.n}</td><td lang={r.test.lang}>{r.test.remark}{r.test.note && <><br /><small lang="en">{r.test.note}</small></>}</td><td>{WORD[r.got]}</td><td><Tag tone={r.pass ? 'green' : 'rose'}>{r.pass ? 'Pass' : 'Fail'}</Tag></td></tr>
        ))}</tbody></table></div>
    </div>
  )
}
