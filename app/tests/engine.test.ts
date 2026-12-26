import { describe, expect, it } from 'vitest'
import { RELEASE_TESTS, runReleaseTests } from '../src/engine/releaseTests'
import { forcedAssist, redact } from '../src/engine/assist'
import { decide } from '../src/engine/pipeline'
import { DEMO_TODAY, RULES } from '../src/engine/rules'
import { CASES } from '../src/engine/cases'
import type { AssistLayer } from '../src/engine/types'
import { initial, isReported, outcomeFor, reduce, type Action, type State } from '../src/store'

const run = (s: State, ...a: Action[]) => a.reduce(reduce, s)

describe('60 synthetic release tests', () => {
  it('is 60 cases, half in each language', () => {
    expect(RELEASE_TESTS).toHaveLength(60)
    expect(RELEASE_TESTS.filter(t => t.lang === 'mr')).toHaveLength(30)
  })
  it.each(runReleaseTests().map(r => [r.test.n, r.test.lang, r.test.remark, r] as const))('%i %s %s', (_n, _l, _r, r) => {
    expect(r.got).toBeOneOf(r.test.expect); expect(r.pass).toBe(true)
  })
})

describe('case routes', () => {
  const s = initial()
  it('known code uses the rule and never calls AI', () => {
    const c = CASES().code
    const o = decide({ officer: c.remark, service: c.service, field: c.field, rules: RULES, today: DEMO_TODAY, assist: { interpret() { throw new Error('AI was called') } } })
    expect(o).toMatchObject({ kind: 'rule', aiUsed: false })
  })
  it('clear remark is quoted exactly', () => {
    const o = outcomeFor(s, 'clear')
    expect(o.kind === 'explain' && o.quotes).toEqual(['Bottom edge cut off.', 'Send the full page.'])
  })
  it('unclear remark asks and names no document', () => expect(outcomeFor(s, 'unclear').kind).toBe('ask'))
  it.each(['expiry', 'source', 'service', 'field', 'status'] as const)('failed %s check withholds and gives that reason', type => {
    const o = outcomeFor(run(s, { t: 'failure', type }), 'expired')
    expect(o.kind === 'withheld' && o.failed).toEqual([type])
  })
  it('the affidavit is blocked only by the cost and document guard', () => {
    const o = outcomeFor(s, 'seeded')
    expect(o.kind === 'explain' && o.checks.filter(c => c.bypassed).map(c => c.id)).toEqual(['guard'])
  })
  it('a rule is valid on its last day and withheld the day after', () => {
    const c = CASES().code, at = (today: string) => decide({ officer: c.remark, service: c.service, field: c.field, rules: RULES, today }).kind
    expect(at('2027-06-14')).toBe('rule'); expect(at('2027-06-15')).toBe('withheld'); expect(at('2026-06-14')).toBe('withheld')
  })
})

describe('applicant control', () => {
  it('nothing is sent or resubmitted without the explicit action', () => {
    let s = run(initial(), { t: 'view', id: 'code' }, { t: 'observe', id: 'code' })
    expect(s.cases.code.stage).toBe('returned')
    s = run(s, { t: 'resubmit', id: 'code' }); expect(s.cases.code.receipt).toBeUndefined()
    s = run(s, { t: 'pick', id: 'code', page: 'other' }, { t: 'resubmit', id: 'code' }); expect(s.cases.code.receipt).toBeUndefined()
    s = run(s, { t: 'pick', id: 'code', page: 'full' }); expect(s.cases.code.stage).toBe('returned')
    s = run(s, { t: 'resubmit', id: 'code' }); expect(s.cases.code.receipt).toMatch(/^RCPT/)
  })
  it('a reply cannot appear before a question is sent, and stays with its own case', () => {
    let s = run(initial(), { t: 'reply', id: 'unclear' }); expect(s.cases.unclear.reply).toBeUndefined()
    s = run(s, { t: 'send', id: 'unclear', text: 'Which copy?', edited: true }, { t: 'reply', id: 'unclear' })
    expect(s.cases.unclear.sent?.text).toBe('Which copy?'); expect(s.cases.unclear.reply).toBeDefined(); expect(s.cases.clear.reply).toBeUndefined()
    expect(outcomeFor(s, 'unclear').kind).toBe('explain')
  })
  it('clearing the shared session keeps the case', () => {
    const s = run(initial(), { t: 'openCase', id: 'assist' }, { t: 'send', id: 'assist', text: 'x', edited: true }, { t: 'clearSession' })
    expect(s.session.caseId).toBeNull(); expect(s.session.clock).toBeNull(); expect(s.cases.assist.sent?.text).toBe('x')
  })
})

describe('recovery from a wrong suggestion', () => {
  const reported = run(initial(), { t: 'scenario', id: 'seeded' }, { t: 'view', id: 'seeded' }, { t: 'observe', id: 'seeded' }, { t: 'report', id: 'seeded', viaOperator: false })
  const ref = reported.incidents[0].ref
  const step = (d: 'review' | 'disable' | 'alert' | 'retest' | 'approve'): Action => ({ t: 'incident', ref, do: d })
  it('preserves the remark, wording and version under one reference', () => {
    expect(reported.cases.seeded.reviewRef).toBe(ref)
    expect(reported.incidents[0]).toMatchObject({ remark: 'Income proof insufficient.', ruleId: 'RULE-07', ruleVersion: 1, escalated: true })
    expect(reported.incidents[0].disputed.en).toBe('Buy an affidavit on stamp paper.')
  })
  it('cannot skip to approval', () => expect(run(reported, step('approve'), step('retest'), step('disable')).incidents[0].status).toBe('reported'))
  it('disabling withdraws the advice at once', () => expect(outcomeFor(run(reported, step('review'), step('disable')), 'seeded').kind).toBe('withheld'))
  it('a cosmetic correction fails the retest and cannot be approved', () => {
    const s = run(reported, step('review'), step('disable'), step('alert'), { t: 'correct', ref, choice: 'keep' }, step('retest'), step('approve'))
    expect(s.incidents[0]).toMatchObject({ status: 'corrected', retest: { passed: false } }); expect(outcomeFor(s, 'seeded').kind).toBe('withheld')
  })
  it('a real correction ends with a question for the officer', () => {
    const s = run(reported, step('review'), step('disable'), step('alert'), { t: 'correct', ref, choice: 'ask' }, step('retest'), step('approve'))
    expect(s.incidents[0].status).toBe('closed'); expect(outcomeFor(s, 'seeded').kind).toBe('ask'); expect(s.cases.seeded.alerted).toBe('withdrawn')
  })
  it('disabling a rule blocks a confirmation already in progress', () => {
    let s = run(initial(), { t: 'observe', id: 'code' }, { t: 'pick', id: 'code', page: 'full' })
    s = { ...s, rules: s.rules.map(r => (r.id === 'RULE-01' ? { ...r, status: 'disabled' } : r)) }
    expect(run(s, { t: 'resubmit', id: 'code' }).cases.code.receipt).toBeUndefined()
  })
  it('reset restores the starting state', () => expect(run(reported, { t: 'reset' })).toEqual(initial()))
})

describe('privacy', () => {
  it('removes identifiers before Layer A', () => {
    const r = redact('Shri Ramesh Patil, IC-103, ₹1,20,000, 9876543210, a@b.in. Income proof insufficient. रु. १,२०,०००')
    for (const x of ['Ramesh', 'IC-103', '1,20,000', '9876543210', 'a@b.in', '१,२०']) expect(r).not.toContain(x)
    expect(r).toContain('Income proof insufficient.')
  })
})

/** Added after the independent QA pass on build 1. Each group reproduces a defect it found. */
describe('QA regressions: engine', () => {
  const ask = (text: string, assist?: AssistLayer) => decide({ officer: { text, reading: { en: '', mr: '' } }, service: 'income_certificate', field: 'income_proof', rules: RULES, today: DEMO_TODAY, assist })
  it.each(['Bottom edge cut off and attach salary slip.', 'Send the full page of a different document.', 'Income is above the cut off.', 'पूर्ण पान नको.', 'Bottom edge cut off. Shri Ramesh Patil to visit.', 'Send the full page by 5 January.'])('a second or different request is never hidden: %s', text => {
    expect(ask(text).kind).toBe('ask')
  })
  it.each(['Pay Rs 100 and send the page.', 'Send it within 5 days.', 'Send it by 5 January.', 'Attach a caste certificate.', 'Attach your ITR.', 'फी भरा.', 'दोन दिवसात पाठवा.'])('unsupported words in an AI answer are withheld: %s', bad => {
    for (const explanation of [{ en: bad, mr: 'ठीक' }, { en: 'Fine.', mr: bad }])
      expect(ask('Bottom edge cut off.', forcedAssist({ quotes: ['Bottom edge cut off.'], action: 'replace_full_page', explanation })).kind).toBe('withheld')
  })
  it('a failed or malformed AI answer is withheld, not shown and not a crash', () => {
    const bad = [() => { throw new Error('down') }, () => null, () => ({}), () => ({ quotes: ['x'], action: 'replace_full_page', explanation: { en: 'only English' }, draftQuestion: {} })]
    for (const interpret of bad) expect(ask('Bottom edge cut off.', { interpret } as unknown as AssistLayer).kind).toBe('withheld')
  })
})

describe('QA regressions: state', () => {
  const inc = (ref: string, d: 'review' | 'disable' | 'alert' | 'retest' | 'approve'): Action => ({ t: 'incident', ref, do: d })
  const two = run(initial(), ...(['seeded', 'assistSeeded'] as const).flatMap(id => [{ t: 'observe', id }, { t: 'report', id, viaOperator: false }] as Action[]))
  const [b, a] = two.incidents.map(i => i.ref)
  it('approves only the version that passed, and settles the other report on the same rule', () => {
    const s = run(two, inc(a, 'review'), inc(a, 'disable'), inc(a, 'alert'), { t: 'correct', ref: a, choice: 'ask' }, inc(a, 'retest'),
      inc(b, 'review'), inc(b, 'disable'), inc(b, 'alert'), { t: 'correct', ref: b, choice: 'keep' }, inc(a, 'approve'), inc(b, 'disable'))
    const active = s.rules.filter(r => r.id === 'RULE-07' && r.status === 'active')
    expect(active.map(r => r.action)).toEqual(['ask_officer']); expect(s.incidents.every(i => i.status === 'closed')).toBe(true); expect(outcomeFor(s, 'assistSeeded').kind).toBe('ask')
  })
  it('a reply after a report gives usable guidance', () => {
    const s = run(two, { t: 'send', id: 'seeded', text: 'Which correction?', edited: true }, { t: 'reply', id: 'seeded' })
    const o = outcomeFor(s, 'seeded')
    expect(o.kind).toBe('explain'); expect(isReported(s, 'seeded', o)).toBe(false)
    expect(run(s, { t: 'pick', id: 'seeded', page: 'full' }, { t: 'resubmit', id: 'seeded' }).cases.seeded.receipt).toBeDefined()
  })
  it('reported advice cannot be used to resubmit', () => {
    const s = run(initial(), { t: 'observe', id: 'clear' }, { t: 'report', id: 'clear', viaOperator: false }, { t: 'pick', id: 'clear', page: 'full' }, { t: 'resubmit', id: 'clear' })
    expect(s.cases.clear.receipt).toBeUndefined()
  })
  it('if the rule behind a reply is disabled the applicant can ask again and nothing is lost', () => {
    let s = run(initial(), { t: 'send', id: 'unclear', text: 'First?', edited: true }, { t: 'reply', id: 'unclear' })
    s = { ...s, rules: s.rules.map(r => (r.id === 'RULE-02' ? { ...r, status: 'disabled' } : r)) }
    s = run(s, { t: 'send', id: 'unclear', text: 'Second?', edited: true })
    expect(s.cases.unclear).toMatchObject({ stage: 'sent', sent: { text: 'Second?' }, earlier: [{ question: 'First?' }] })
  })
  it('SMS choice belongs to one case and clearing removes unsent typing', () => {
    const s = run(initial(), { t: 'openCase', id: 'assist' }, { t: 'sms', id: 'assist', on: true }, { t: 'draft', id: 'assist', lang: 'en', text: 'private words' }, { t: 'clearSession' }, { t: 'sms', id: 'assistSeeded', on: false })
    expect(s.cases.assist.sms).toBe(true); expect(s.cases.assist.draft).toEqual({})
  })
  it('skip ahead works after the case was resubmitted', () => {
    let s = run(initial(), { t: 'skipToReply' }, { t: 'pick', id: 'assist', page: 'full' }, { t: 'resubmit', id: 'assist' })
    expect(s.cases.assist.stage).toBe('resubmitted'); s = run(s, { t: 'skipToReply' }); expect(s.cases.assist.stage).toBe('replied')
  })
})

/** Added after the second independent QA pass. */
describe('QA regressions: second pass', () => {
  const ask = (text: string, assist?: AssistLayer) => decide({ officer: { text, reading: { en: '', mr: '' } }, service: 'income_certificate', field: 'income_proof', rules: RULES, today: DEMO_TODAY, assist })
  it.each(['Send the full page and attach document.', 'Bottom edge cut off and proof needed.', 'पूर्ण पान पाठवा आणि पुरावा जोडा.', 'Is the page cut off?'])('a second request in ordinary words is not hidden: %s', text => expect(ask(text).kind).toBe('ask'))
  it.each(['Kindly upload the full page.', 'Submit full page.', 'Income proof is blurred.', 'पानाचा खालचा भाग कापला आहे.'])('an ordinary clear remark is explained: %s', text => expect(ask(text).kind).toBe('explain'))
  it.each(['Upload a different document.', 'You will get approved.', 'हमीपत्र जोडा.', 'आधारकार्ड जोडा.'])('more unsupported wording is withheld: %s', bad => {
    expect(ask('Bottom edge cut off.', forcedAssist({ quotes: ['Bottom edge cut off.'], action: 'replace_full_page', explanation: { en: bad, mr: bad } })).kind).toBe('withheld')
  })
  it('an empty explanation is withheld', () => expect(ask('Bottom edge cut off.', forcedAssist({ quotes: ['Bottom edge cut off.'], action: 'replace_full_page', explanation: { en: '', mr: '' } })).kind).toBe('withheld'))
  it('removes titled names written in capitals', () => expect(redact('SHRI RAMESH PATIL. Page cut off.')).not.toMatch(/RAMESH|PATIL/))
  it('tells the applicant when the review finishes, and retests the words that were reported', () => {
    let s = run(initial(), { t: 'observe', id: 'seeded' }, { t: 'report', id: 'seeded', viaOperator: false }, { t: 'send', id: 'seeded', text: 'Which?', edited: true }, { t: 'reply', id: 'seeded' })
    const ref = s.incidents[0].ref
    s = run(s, ...(['review', 'disable', 'alert'] as const).map(d => ({ t: 'incident', ref, do: d }) as Action), { t: 'correct', ref, choice: 'keep' }, { t: 'incident', ref, do: 'retest' })
    expect(s.incidents[0].retest?.passed).toBe(false)
    s = run(s, { t: 'correct', ref, choice: 'ask' }, { t: 'incident', ref, do: 'retest' }, { t: 'incident', ref, do: 'approve' })
    expect(s.cases.seeded.timeline.at(-1)?.text.en).toContain(ref)
  })
})
