import { useMemo, useState } from 'react'
import { reportsOf, useStore } from '../store'
import type { Rule } from '../engine/types'
import { NEEDED, type RemarkReport } from '../engine/learn'
import { phrase } from '../engine/validate'
import { Btn, Notice, Origin, ReadIn, Tag, useRead } from '../ui'

/** Which remarks leave applicants guessing, and which answers are repeated often enough to become a rule. */
export function Remarks() {
  const { s } = useStore(), show = useRead()
  const reports = useMemo(() => reportsOf(s), [s])
  const rows = reports.filter(r => r.asked > 0 || r.verdict === 'proposed'), total = rows.reduce((n, r) => n + r.asked, 0)
  const learned = s.rules.filter(r => r.origin), [open, setOpen] = useState<string>()
  if (!rows.length) return <section className="empty"><h2>No questions yet</h2><p>When applicants have to ask what a remark means, the remark appears here with the answers officers gave.</p></section>
  let sum = 0, half = 0
  while (half < rows.length && sum < total / 2) sum += rows[half++].asked
  const max = rows[0].asked, chosen = rows.find(r => r.key === open) ?? rows.find(r => r.verdict === 'proposed') ?? rows.find(r => r.verdict === 'ready') ?? rows[0]
  return (
    <div className="remarks">
      <div className="finding">
        <h2>{total < NEEDED ? `${total} ${total === 1 ? 'question' : 'questions'} asked so far` : `${half} ${half === 1 ? 'remark' : 'remarks'} caused ${sum} of the ${total} questions applicants had to ask`}</h2>
        <p>Each one names a problem but not the correction. Where officers keep giving the same answer, it can be drafted as a rule. Revenue decides if it goes live.</p>
      </div>
      {learned.filter(r => r.status === 'active').map(r => <Live key={r.id} r={r} waiting={reports.find(x => r.phrases?.includes(x.key))} />)}
      <div className="remark-desk">
        <ul className="bars" aria-label="Remarks, by number of questions">
          {rows.map(r => (
            <li key={r.key}>
              <button type="button" data-remark={r.key} aria-current={r.key === chosen.key ? 'true' : undefined} onClick={() => setOpen(r.key)}>
                <q lang={show(r.text).lang}>{show(r.text).text}</q>
                <span className="bar"><i style={{ width: `${(r.asked / max) * 100}%` }} /></span><b>{r.asked}</b>
                <small>{VERDICT[r.verdict]}</small>
              </button>
            </li>
          ))}
        </ul>
        <Detail key={chosen.key + chosen.verdict} r={chosen} draft={s.rules.find(x => x.status === 'draft' && x.phrases?.includes(chosen.key))} />
      </div>
    </div>
  )
}
const VERDICT: Record<RemarkReport['verdict'], string> = {
  ready: 'Same answer each time. Can be drafted as a rule', proposed: 'Rule drafted, not live', differs: 'Officers mean different things', specific: 'The answer depends on the applicant', more: `Fewer than ${NEEDED} answers so far`, clear: 'Has an approved instruction',
}

const Live = ({ r, waiting }: { r: Rule; waiting?: RemarkReport }) => (
  <Notice tone="green" title={`${r.id} is live: “${r.origin!.remark}”`}>
    <p>Applicants with this remark now read “{r.instruction.en}” at once, without asking. {waiting && waiting.open.length > 0 && `${waiting.open.length} open applications carry this remark today.`}</p>
  </Notice>
)

function Detail({ r, draft }: { r: RemarkReport; draft?: Rule }) {
  const { do: go } = useStore()
  const [source, setSource] = useState(''), show = useRead(), said = show(r.text)
  const top = r.answers[0]
  return (
    <section className="remark-detail stack" id="remark-detail">
      <header><ReadIn of={r.text} /><blockquote lang={said.lang}>“{said.text}”</blockquote><Origin shown={said} text={r.text} /><p>On {r.used} {r.used === 1 ? 'application' : 'applications'}. {r.asked} {r.asked === 1 ? 'applicant' : 'applicants'} had to ask what it meant, and {r.answered} {r.answered === 1 ? 'has' : 'have'} an answer.</p></header>
      {r.answers.length > 0 && (
        <div>
          <h3>What officers said they meant</h3>
          <ul className="meant">{r.answers.map(a => <li key={a.text}><b>{a.n}</b><span lang={show(a.text).lang}>{show(a.text).text}</span></li>)}</ul>
        </div>
      )}
      {r.verdict === 'ready' && <>
        <p>{top.n === r.answered ? `All ${r.answered}` : `${top.n} of ${r.answered}`} answers say the same thing, and it holds for every applicant: no document, cost or date is named.</p>
        <div className="actions"><Btn id="draft-rule" onClick={() => go({ t: 'propose', key: r.key })}>Draft a rule from this answer</Btn></div>
      </>}
      {r.verdict === 'differs' && <Notice tone="amber" title="This cannot become a rule"><p>The same words have meant {r.answers.length} different corrections. Applicants will keep getting a question, because a fixed answer would be wrong for some of them. Officers can pick an exact line instead of this wording.</p></Notice>}
      {r.verdict === 'specific' && <Notice tone="amber" title="This cannot become a rule"><p>The answer names a document or entry that depends on the applicant, so the officer has to confirm it each time.</p></Notice>}
      {r.verdict === 'more' && <p className="fine">A rule can be drafted after {NEEDED} answers, if at least 9 in 10 agree.</p>}
      {draft && (
        <ol className="workflow">
          <li className="done"><b>1</b><div><strong>Draft the rule</strong><small>Portal staff, done</small><div className="body"><p className="follow"><small>{draft.id}, for the exact remark “{draft.origin!.remark}”</small>{draft.instruction.en}</p></div></div></li>
          <li className={draft.tried?.passed ? 'done' : 'now'}><b>2</b><div><strong>Test it</strong><small>Portal staff{draft.tried?.passed && ', done'}</small>
            <div className="body">{draft.tried ? <p>{draft.tried.ok} of {draft.tried.of} rule tests passed. The remark {draft.tried.own ? 'now leads to this instruction' : 'does not reach this instruction'}.</p> : <><p>Runs the 60 rule tests with this rule switched on, then the remark itself.</p><Btn id="try-rule" onClick={() => go({ t: 'tryRule', id: draft.id })}>Run the tests</Btn></>}</div></div></li>
          <li className={draft.tried?.passed ? 'now' : ''}><b>3</b><div><strong>Approve it</strong><small>Revenue approver</small>
            {draft.tried?.passed && <div className="body fix"><label htmlFor="rule-source">Order or circular this instruction rests on</label><input id="rule-source" maxLength={80} value={source} onChange={e => setSource(e.target.value)} /><p className="fine">Repeated answers are not an authority. Without a source the rule stays off.</p>
              <div className="actions"><Btn id="approve-rule" disabled={source.trim().length < 3} onClick={() => go({ t: 'approveRule', id: draft.id, source })}>Approve and switch on</Btn><Btn kind="plain" onClick={() => go({ t: 'dropRule', id: draft.id })}>Discard the draft</Btn></div></div>}</div></li>
        </ol>
      )}
      {r.now !== 'ask' && !draft && <p><Tag tone="green">Applicants with this remark see an approved instruction.</Tag></p>}
      <p className="fine">Matched on exact wording: “{phrase(r.text)}”.</p>
    </section>
  )
}
