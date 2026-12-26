import { describe, expect, it } from 'vitest'
import { RELEASE_TESTS, runReleaseTests } from '../src/engine/releaseTests'
import { forcedAssist, redact } from '../src/engine/assist'
import { decide } from '../src/engine/pipeline'
import { TODAY, RULES } from '../src/engine/rules'
import { CASES, FIELDS, asOfficerText, isDocument, type NewCase } from '../src/engine/cases'
import type { AssistLayer, Field } from '../src/engine/types'
import { introduced } from '../src/engine/validate'
import { clarity, fieldOf, isClear } from '../src/engine/clarity'
import { REAL_REMARKS } from '../src/data/remarks'
import { testApplications } from '../src/data/testdata'
import { HOW_TO, PROBLEMS, PROBLEM_IDS } from '../src/reader/problems'
import { SURE, readRemark } from '../src/reader/read'
import report from '../src/reader/report.json'
import { LABELS } from '../model/labels'
import { draftFor } from '../src/flows'
import { withExamples, withTestData } from './data'
import { ASKS, ASK_IDS } from '../src/reader/asks'
import { detailsOf, withFindings } from '../src/reader/compose'
import { word } from '../src/reader/wording'
import { withExamples as opened, initial, isReported, reportsOf, outcomeFor, reduce, type Action, type State } from '../src/store'

/** The officer's reply that comes with each example application. */
const reply = (id: string): Action => ({ t: 'answer', id, text: CASES()[id].scriptedReply! })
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
  const s = withExamples()
  it('known code uses the rule and never calls AI', () => {
    const c = CASES().code
    const o = decide({ officer: c.remark, service: c.service, field: c.field, rules: RULES, today: TODAY, assist: { interpret() { throw new Error('AI was called') } } })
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
    let s = run(withExamples(), { t: 'view', id: 'code' }, { t: 'observe', id: 'code' })
    expect(s.cases.code.stage).toBe('returned')
    s = run(s, { t: 'resubmit', id: 'code' }); expect(s.cases.code.receipt).toBeUndefined()
    s = run(s, { t: 'pick', id: 'code', page: 'other' }, { t: 'resubmit', id: 'code' }); expect(s.cases.code.receipt).toBeUndefined()
    s = run(s, { t: 'pick', id: 'code', page: 'full' }); expect(s.cases.code.stage).toBe('returned')
    s = run(s, { t: 'resubmit', id: 'code' }); expect(s.cases.code.receipt).toMatch(/^RCPT/)
  })
  it('a reply cannot appear before a question is sent, and stays with its own case', () => {
    let s = run(withExamples(), reply('unclear')); expect(s.cases.unclear.reply).toBeUndefined()
    s = run(s, { t: 'send', id: 'unclear', text: 'Which copy?', edited: true }, reply('unclear'))
    expect(s.cases.unclear.sent?.text).toBe('Which copy?'); expect(s.cases.unclear.reply).toBeDefined(); expect(s.cases.clear.reply).toBeUndefined()
    expect(outcomeFor(s, 'unclear').kind).toBe('explain')
  })
  it('clearing the shared session keeps the case', () => {
    const s = run(withExamples(), { t: 'openCase', id: 'assist' }, { t: 'send', id: 'assist', text: 'x', edited: true }, { t: 'clearSession' })
    expect(s.session.caseId).toBeNull(); expect(s.session.clock).toBeNull(); expect(s.cases.assist.sent?.text).toBe('x')
  })
})

describe('recovery from a wrong suggestion', () => {
  const reported = run(withExamples(), { t: 'scenario', id: 'seeded' }, { t: 'view', id: 'seeded' }, { t: 'observe', id: 'seeded' }, { t: 'report', id: 'seeded', viaOperator: false })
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
    let s = run(withExamples(), { t: 'observe', id: 'code' }, { t: 'pick', id: 'code', page: 'full' })
    s = { ...s, rules: s.rules.map(r => (r.id === 'RULE-01' ? { ...r, status: 'disabled' } : r)) }
    expect(run(s, { t: 'resubmit', id: 'code' }).cases.code.receipt).toBeUndefined()
  })
  it('reset restores the starting state', () => expect(run(reported, { t: 'reset' })).toEqual(opened()))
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
  const ask = (text: string, assist?: AssistLayer) => decide({ officer: { text, reading: { en: '', mr: '' } }, service: 'income_certificate', field: 'income_proof', rules: RULES, today: TODAY, assist })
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
  const two = run(withExamples(), ...(['seeded', 'assistSeeded'] as const).flatMap(id => [{ t: 'observe', id }, { t: 'report', id, viaOperator: false }] as Action[]))
  const [b, a] = two.incidents.map(i => i.ref)
  it('approves only the version that passed, and settles the other report on the same rule', () => {
    const s = run(two, inc(a, 'review'), inc(a, 'disable'), inc(a, 'alert'), { t: 'correct', ref: a, choice: 'ask' }, inc(a, 'retest'),
      inc(b, 'review'), inc(b, 'disable'), inc(b, 'alert'), { t: 'correct', ref: b, choice: 'keep' }, inc(a, 'approve'), inc(b, 'disable'))
    const active = s.rules.filter(r => r.id === 'RULE-07' && r.status === 'active')
    expect(active.map(r => r.action)).toEqual(['ask_officer']); expect(s.incidents.every(i => i.status === 'closed')).toBe(true); expect(outcomeFor(s, 'assistSeeded').kind).toBe('ask')
  })
  it('a reply after a report gives usable guidance', () => {
    const s = run(two, { t: 'send', id: 'seeded', text: 'Which correction?', edited: true }, reply('seeded'))
    const o = outcomeFor(s, 'seeded')
    expect(o.kind).toBe('explain'); expect(isReported(s, 'seeded', o)).toBe(false)
    expect(run(s, { t: 'pick', id: 'seeded', page: 'full' }, { t: 'resubmit', id: 'seeded' }).cases.seeded.receipt).toBeDefined()
  })
  it('reported advice cannot be used to resubmit', () => {
    const s = run(withExamples(), { t: 'observe', id: 'clear' }, { t: 'report', id: 'clear', viaOperator: false }, { t: 'pick', id: 'clear', page: 'full' }, { t: 'resubmit', id: 'clear' })
    expect(s.cases.clear.receipt).toBeUndefined()
  })
  it('if the rule behind a reply is disabled the applicant can ask again and nothing is lost', () => {
    let s = run(withExamples(), { t: 'send', id: 'unclear', text: 'First?', edited: true }, reply('unclear'))
    s = { ...s, rules: s.rules.map(r => (r.id === 'RULE-02' ? { ...r, status: 'disabled' } : r)) }
    s = run(s, { t: 'send', id: 'unclear', text: 'Second?', edited: true })
    expect(s.cases.unclear).toMatchObject({ stage: 'sent', sent: { text: 'Second?' }, earlier: [{ question: 'First?' }] })
  })
  it('SMS choice belongs to one case and clearing removes unsent typing', () => {
    const s = run(withExamples(), { t: 'openCase', id: 'assist' }, { t: 'sms', id: 'assist', on: true }, { t: 'draft', id: 'assist', lang: 'en', text: 'private words' }, { t: 'clearSession' }, { t: 'sms', id: 'assistSeeded', on: false })
    expect(s.cases.assist.sms).toBe(true); expect(s.cases.assist.draft).toEqual({})
  })
})

/** Added after the second independent QA pass. */
describe('QA regressions: second pass', () => {
  const ask = (text: string, assist?: AssistLayer) => decide({ officer: { text, reading: { en: '', mr: '' } }, service: 'income_certificate', field: 'income_proof', rules: RULES, today: TODAY, assist })
  it.each(['Send the full page and attach document.', 'Bottom edge cut off and proof needed.', 'पूर्ण पान पाठवा आणि पुरावा जोडा.', 'Is the page cut off?'])('a second request in ordinary words is not hidden: %s', text => expect(ask(text).kind).toBe('ask'))
  it.each(['Kindly upload the full page.', 'Submit full page.', 'Income proof is blurred.', 'पानाचा खालचा भाग कापला आहे.'])('an ordinary clear remark is explained: %s', text => expect(ask(text).kind).toBe('explain'))
  it.each(['Upload a different document.', 'You will get approved.', 'हमीपत्र जोडा.', 'आधारकार्ड जोडा.'])('more unsupported wording is withheld: %s', bad => {
    expect(ask('Bottom edge cut off.', forcedAssist({ quotes: ['Bottom edge cut off.'], action: 'replace_full_page', explanation: { en: bad, mr: bad } })).kind).toBe('withheld')
  })
  it('an empty explanation is withheld', () => expect(ask('Bottom edge cut off.', forcedAssist({ quotes: ['Bottom edge cut off.'], action: 'replace_full_page', explanation: { en: '', mr: '' } })).kind).toBe('withheld'))
  it('removes titled names written in capitals', () => expect(redact('SHRI RAMESH PATIL. Page cut off.')).not.toMatch(/RAMESH|PATIL/))
  it('tells the applicant when the review finishes, and retests the words that were reported', () => {
    let s = run(withExamples(), { t: 'observe', id: 'seeded' }, { t: 'report', id: 'seeded', viaOperator: false }, { t: 'send', id: 'seeded', text: 'Which?', edited: true }, reply('seeded'))
    const ref = s.incidents[0].ref
    s = run(s, ...(['review', 'disable', 'alert'] as const).map(d => ({ t: 'incident', ref, do: d }) as Action), { t: 'correct', ref, choice: 'keep' }, { t: 'incident', ref, do: 'retest' })
    expect(s.incidents[0].retest?.passed).toBe(false)
    s = run(s, { t: 'correct', ref, choice: 'ask' }, { t: 'incident', ref, do: 'retest' }, { t: 'incident', ref, do: 'approve' })
    expect(s.cases.seeded.timeline.at(-1)?.text.en).toContain(ref)
  })
})

/** Remarks an applicant may type. None of them names a rule, so each must lead to a question, never to advice. */
describe('any remark', () => {
  const at = (text: string, field: Field = 'income_proof') => decide({ officer: asOfficerText(text), service: 'income_certificate', field, rules: RULES, today: TODAY })
  it.each([
    ['Attach Form 16', 'Form 16'], ['Talathi report pending', 'report'], ['Name mismatch in Aadhaar', 'name'], ['Old income proof, submit latest', 'year'], ['Visit office with original documents', 'visiting'],
    ['Documents incomplete', 'missing'], ['Signature missing', 'signature'], ['Income does not match', 'match'], ['तलाठी अहवाल नाही', 'report'], ['नावात फरक आहे', 'name'], ['Affidavit required', 'affidavit'],
  ])('%s asks about the open point', (remark, word) => {
    const o = at(remark); expect(o.kind).toBe('ask'); expect(o.kind === 'ask' && o.draft.en.toLowerCase()).toContain(word.toLowerCase())
  })
  it.each(Object.keys(FIELDS) as Field[])('odd input for %s never crashes and never gives advice', field => {
    for (const x of ['?', '....', 'asdf qwer', '12345', 'C99', 'c07', '<b>x</b>', 'Rejected', 'ok', '👍', 'x'.repeat(600), 'Pay Rs 500 at the counter']) expect(at(x, field).kind).toBeOneOf(['ask', 'withheld'])
  })
  it('a document name is only repeated when the officer used it', () => {
    for (const x of ['Proof not proper', 'Income proof insufficient.', 'Documents incomplete']) { const o = at(x); expect(o.kind === 'ask' && o.draft.en).not.toMatch(/form 16|affidavit|salary|passbook|ration/i) }
  })
  it('a copy problem on another document uses the rule for that document', () => {
    const o = at('Address proof is blurred.', 'address_proof'); expect(o.kind === 'explain' && o.rule.id).toBe('RULE-08')
    expect(at('Address proof is blurred.', 'income_proof').kind).toBe('ask')
  })
  it.each(['Upload a readable copy of the same document.', 'त्याच कागदपत्राची वाचता येईल अशी स्पष्ट प्रत अपलोड करा.', 'Upload a copy that shows the full page of the same document.', 'त्याच कागदपत्राचे पूर्ण पान दिसेल अशी प्रत अपलोड करा.'])('the office’s ready-made reply is understood for every document: %s', text => {
    for (const f of (Object.keys(FIELDS) as Field[]).filter(isDocument)) expect(at(text, f).kind).toBe('explain')
  })
})

describe('own applications and the tehsil office', () => {
  const add = (remark: string, more: Partial<NewCase> = {}, via: 'online' | 'kendra' = 'online'): Action => ({ t: 'add', via, form: { ref: 'T-1', remark, field: 'income_proof', ...more } })
  const id = 'own-1', file = { name: 'a.pdf', size: 1, image: false, url: 'blob:x' }
  const asked = run(initial(), add('Old proof'), { t: 'send', id, text: 'Which year?', edited: true })
  it('starts empty', () => expect(initial()).toMatchObject({ cases: {}, scenario: null, examples: false }))
  it('an exact answer lets the applicant attach that document, desk by desk, to the certificate', () => {
    let s = run(asked, { t: 'answer', id, text: asOfficerText('Attach this document: Form 16.'), direct: { kind: 'document', detail: { en: 'Form 16', mr: 'फॉर्म 16' } } })
    expect(run(s, { t: 'resubmit', id }).cases[id].stage).toBe('replied') // nothing attached
    s = run(s, { t: 'attach', id, file }, { t: 'resubmit', id }); expect(s.cases[id]).toMatchObject({ stage: 'resubmitted', desk: 0 })
    s = run(s, { t: 'accept', id }, { t: 'accept', id }); expect(s.cases[id]).toMatchObject({ stage: 'resubmitted', desk: 2 })
    s = run(s, { t: 'accept', id }); expect(s.cases[id].stage).toBe('issued'); expect(run(s, { t: 'accept', id }, { t: 'sendBack', id, remark: asOfficerText('x') }).cases[id].stage).toBe('issued')
  })
  it('an entry needs both the entry and its corrected value', () => {
    const s = run(asked, { t: 'answer', id, text: asOfficerText('Correct this entry'), direct: { kind: 'entry', detail: { en: 'Name', mr: 'नाव' } } })
    expect(run(s, { t: 'fix', id, fix: { entry: 'Name', value: ' ' } }, { t: 'resubmit', id }).cases[id].stage).toBe('replied')
    expect(run(s, { t: 'fix', id, fix: { entry: 'Name', value: 'Sample' } }, { t: 'resubmit', id }).cases[id].stage).toBe('resubmitted')
  })
  it('a visit cannot be answered with an upload, and only the office moves it on', () => {
    const s = run(asked, { t: 'answer', id, text: asOfficerText('Visit'), direct: { kind: 'visit', detail: { en: 'original', mr: 'मूळ' } } }, { t: 'attach', id, file }, { t: 'resubmit', id })
    expect(s.cases[id].stage).toBe('replied'); expect(run(s, { t: 'accept', id }).cases[id]).toMatchObject({ stage: 'resubmitted', desk: 1 })
  })
  it('the office cannot accept before the applicant has sent anything', () => {
    expect(run(asked, { t: 'accept', id }).cases[id].stage).toBe('sent'); expect(run(initial(), add('Old proof'), { t: 'accept', id }).cases[id].stage).toBe('returned')
  })
  it('a second return keeps the exchange and drops the old file', () => {
    const s = run(asked, { t: 'answer', id, text: asOfficerText('Attach Form 16'), direct: { kind: 'document', detail: { en: 'Form 16', mr: 'फॉर्म 16' } } }, { t: 'attach', id, file }, { t: 'resubmit', id }, { t: 'sendBack', id, remark: asOfficerText('Page is cut off.') })
    expect(s.cases[id]).toMatchObject({ stage: 'returned', returns: 2, file: undefined, reply: undefined, earlier: [{ question: 'Which year?' }] }); expect(outcomeFor(s, id).kind).toBe('explain')
  })
  it('entering the same number again reopens it, and a new remark is a new return', () => {
    expect(Object.keys(run(asked, add('Old proof')).cases)).toEqual([id]); expect(run(asked, add('Old proof')).cases[id].stage).toBe('sent')
    expect(run(asked, add('Page is blurred.')).cases[id]).toMatchObject({ returns: 2, stage: 'returned', remark: { text: 'Page is blurred.' } })
  })
  it('own applications never use the wrong-suggestion example', () => {
    const o = outcomeFor(run(withExamples(), add('Income proof insufficient.')), id); expect(o.kind).toBe('ask')
  })
  it('clearing a shared session drops the chosen file, and clear everything leaves nothing', () => {
    const s = run(initial(), { t: 'newSession' }, add('Page is blurred.', {}, 'kendra'), { t: 'attach', id, file }); expect(s.session.caseId).toBe(id)
    expect(run(s, { t: 'clearSession' }).cases[id].file).toBeUndefined(); expect(run(s, { t: 'reset' })).toEqual(initial())
  })
})

describe('the remark reader and what it is allowed to say', () => {
  it.each(PROBLEM_IDS)('%s: every text is in both languages and names no document, cost or date', id => {
    const p = PROBLEMS[id], all = [p.about, p.missing, p.question, ...p.steps.flatMap(x => [x.look, x.found])]
    for (const x of all) { expect(x.en.trim()).not.toBe(''); expect(x.mr).toMatch(/[\u0900-\u097F]/) }
    expect(p.steps.length).toBeGreaterThan(0); expect(introduced([p.question, ...p.steps.map(x => x.found)], '')).toEqual([])
  })
  it('how-to steps exist for every correction a rule can approve, and add no document or cost', () => {
    for (const a of ['replace_readable', 'replace_full_page', 'sign_again'] as const) { expect(HOW_TO[a]!.length).toBeGreaterThan(2); expect(introduced(HOW_TO[a]!, '')).toEqual([]) }
  })
  it('the score shown on screen is the score this reader gets now', () => {
    const right = REAL_REMARKS.filter(r => readRemark(r.text).problem === LABELS[r.text]).length
    expect({ of: REAL_REMARKS.length, right }).toEqual({ of: report.published.of, right: report.published.right })
  })
  it('published remarks lead to a question or an approved instruction, never to invented advice', () => {
    for (const r of REAL_REMARKS) { const o = decide({ officer: asOfficerText(r.text), service: 'income_certificate', field: r.field, rules: RULES, today: TODAY }); expect(o.kind).toBeOneOf(['ask', 'explain', 'rule']); if (o.kind === 'ask') expect(introduced([o.draft], r.text)).toEqual([]) }
  })
  it('being unsure falls back to the general question', () => {
    const r = readRemark('xqzt brmf'); expect(r.sure < SURE || r.problem === 'vague').toBe(true)
  })
  it('what the applicant finds is added to the question, and taken out again', () => {
    const id = 'own-1', s = run(initial(), { t: 'add', via: 'online', form: { ref: 'T', remark: 'date not vailed', field: 'income_proof' } }), first = PROBLEMS.date.steps[0].found.en
    const on = run(s, { t: 'found', id, step: 0, on: true }); expect(draftFor(on, id)!.en).toContain(first)
    expect(draftFor(run(on, { t: 'found', id, step: 0, on: false }), id)!.en).not.toContain(first)
    const own = run(s, { t: 'draft', id, lang: 'en', text: 'My own question.' }, { t: 'found', id, step: 0, on: true }); expect(own.cases[id].draft.en).toBe(`My own question.\n${first} ${PROBLEMS.date.steps[0].ask!.en}`)
    expect(run(own, { t: 'found', id, step: 0, on: false }).cases[id].draft.en).toBe('My own question.')
  })
})

describe('test applications', () => {
  const all = testApplications()
  it('are 120 and the same each time', () => {
    expect(all).toHaveLength(120); expect(testApplications()).toEqual(all); expect(new Set(all.map(c => c.ref)).size).toBe(120)
  })
  it('hold no name, phone number, Aadhaar number, amount or file', () => {
    const text = JSON.stringify(all); expect(text).not.toMatch(/\d{10}|\d{4} \d{4} \d{4}|₹|Rs\.? ?\d|श्री |Shri |Smt/); expect(all.every(c => !c.file)).toBe(true); expect(new Set(all.flatMap(c => c.fix ? [c.fix.value] : []))).toEqual(new Set(['As on the Aadhaar card', 'आधार कार्डाप्रमाणे']))
  })
  it('never appear as the applicant’s own', () => expect(withTestData().scenario).toBeNull())
})

describe('a repeated answer becomes a rule only with a test, a source and an approval', () => {
  const s = withTestData(), ready = reportsOf(s).find(r => r.verdict === 'ready')!, drafted = run(s, { t: 'propose', key: ready.key }), id = drafted.rules.find(r => r.status === 'draft')!.id
  const ask = (x: State) => outcomeFor(run(x, { t: 'add', via: 'online', form: { ref: 'NEW', remark: ready.text, field: 'income_proof' } }), 'own-1').kind
  it('a draft changes nothing', () => { expect(ask(s)).toBe('ask'); expect(ask(drafted)).toBe('ask') })
  it('cannot be approved untested or without a source', () => {
    expect(run(drafted, { t: 'approveRule', id, source: 'Circular 1' }).rules.find(r => r.id === id)!.status).toBe('draft')
    expect(run(drafted, { t: 'tryRule', id }, { t: 'approveRule', id, source: ' ' }).rules.find(r => r.id === id)!.status).toBe('draft')
  })
  it('once approved, the next applicant sees the instruction without asking', () => {
    const live = run(drafted, { t: 'tryRule', id }, { t: 'approveRule', id, source: 'Circular 1' }); expect(live.rules.find(r => r.id === id)!.tried).toMatchObject({ ok: 60, of: 60, passed: true }); expect(ask(live)).toBe('rule')
  })
  it('remarks that officers answer differently can never be drafted', () => {
    for (const r of reportsOf(s).filter(x => x.verdict === 'differs' || x.verdict === 'specific' || x.verdict === 'more')) expect(run(s, { t: 'propose', key: r.key }).rules).toEqual(s.rules)
  })
})

describe('office tools', () => {
  it('undo brings the application back as it was, once', () => {
    const s = withTestData(), id = Object.values(s.cases).find(c => c.stage === 'sent')!.id, sent = run(s, { t: 'answer', id, text: asOfficerText('Page is blurred.') })
    expect(sent.cases[id].stage).toBe('replied'); const back = run(sent, { t: 'undo' }); expect(back.cases[id]).toEqual(s.cases[id]); expect(run(back, { t: 'undo' })).toBe(back)
  })
  it('the wording check tells a vague remark from a complete one', () => {
    expect(isClear(clarity('Give proper proof'))).toBe(false); expect(isClear(clarity('Income proof is cut off at the bottom. Upload the full page.'))).toBe(true)
  })
  it('the first page picks the part of the application only when the remark names it', () => {
    expect(['Self declaration not signed', 'Aadhaar not clear', 'पत्त्याचा पुरावा योग्य नाही.', 'date of birth not matching', 'Talathi report pending', 'Income proof insufficient.', 'Photocopy not clear', 'date not vailed', 'Not proper'].map(fieldOf))
      .toEqual(['self_declaration', 'identity_proof', 'address_proof', 'age_proof', 'income_proof', 'income_proof', null, null, null])
  })
  it('the phone and the staff screen share applications but not their page or language', () => {
    const s = run(initial(), { t: 'pane', pane: 'phone', a: { t: 'add', via: 'online', form: { ref: 'P', remark: 'Not proper', field: 'income_proof' } } }, { t: 'pane', pane: 'phone', a: { t: 'lang', lang: 'mr' } })
    expect(Object.keys(s.cases)).toEqual(['own-1']); expect([s.panes.phone.lang, s.panes.staff.lang, s.lang]).toEqual(['mr', 'en', 'en'])
  })
})

describe('the examples', () => {
  it('are three, and can be taken out without touching what the applicant entered', () => {
    const s = run(opened(), { t: 'add', via: 'online', form: { ref: 'T', remark: 'old proof', field: 'income_proof' } })
    expect(Object.keys(opened().cases)).toHaveLength(3); expect(Object.keys(run(s, { t: 'examples', on: false }).cases)).toEqual(['own-1'])
  })
  it('hold no test application', () => expect(Object.keys(opened().cases).some(id => id.startsWith('test-'))).toBe(false))
  it('the waiting question is what Sudhaar would write today', () => { const c = opened().cases.waiting; expect(draftFor(opened(), 'waiting')!.mr).toBe(c.sent!.text) })
})

describe('questions are short, specific and cover each problem', () => {
  const asks = (text: string, field: Field = 'income_proof') => { const o = decide({ officer: asOfficerText(text), service: 'income_certificate', field, rules: RULES, today: TODAY }); if (o.kind !== 'ask') throw new Error(o.kind); return o }
  it.each([
    ['Land record not signed by talathi', 'Should I get the Talathi’s signature on the land record extract myself?'], ['Submit salary slip for 2024-25', 'Should I add the salary slip, or send it in place of what I attached?'],
    ['Name on aadhaar and salary slip not matching', 'Should I use the name on the salary slip or on the Aadhaar card?'], ['Back side of aadhaar not uploaded', 'Should I send both sides of the Aadhaar card?'],
    ['Income does not match salary slip', 'Should I change the income in my form to match the salary slip?'], ['Rejected by office', undefined],
  ] as const)('%s', (text, want) => { const o = asks(text); expect(o.lines).toHaveLength(1); if (want) expect(o.draft.en).toBe(want) })
  it('two problems get one question each, and never more than three', () => {
    const two = asks('Bottom of 7/12 cut and not signed by talathi'); expect(two.problems).toEqual(['cut_off', 'signature']); expect(two.lines).toHaveLength(2)
    expect(asks('Photo not clear, sign missing, income mismatch, old proof, not attested').lines.length).toBeLessThanOrEqual(3)
  })
  it('every question the page can write is short, in both languages, and names no paper the officer did not', () => {
    for (const f of Object.keys(FIELDS) as Field[]) for (const ask of ASK_IDS) {
      const q = ASKS[ask].say(detailsOf('see remarks', f)); expect(q.en.split(' ').length, q.en).toBeLessThanOrEqual(20); expect(q.mr).toMatch(/[\u0900-\u097F]/); expect(introduced([q], ''), q.en).toEqual([])
    }
    for (const ask of ASK_IDS) if (ask !== 'copy_or_other') expect(ASKS[ask].say(detailsOf('salary slip', 'income_proof')).en.split(' ').length, ask).toBeLessThanOrEqual(15)
  })
  it('what follows from a check adds no document, cost or date', () => { for (const p of Object.values(PROBLEMS)) for (const x of p.steps) if (x.ask) expect(introduced([x.ask], ''), x.ask.en).toEqual([]) })
  it('a finding replaces the general question', () => {
    const o = asks('Sign not present'), q = withFindings(o.lines, o.steps, [0]); expect(q.draft.en).toBe('My self-declaration has no signature. Should I sign it and send it again?')
  })
  it('a financial year is kept for the question, a phone number is not', () => { expect(redact('Salary slip 2024-25 needed')).toContain('2024-25'); expect(redact('2024-25 98765 43210')).not.toMatch(/\d/); expect(redact('call -9876543210')).not.toMatch(/\d/) })
})

describe('help with wording an answer', () => {
  const none = { en: '', mr: '' }, slip = { en: 'Salary slip', mr: 'पगारपत्रक' }
  it('states the problem the officer named, then their choice', () => {
    expect(word('document', slip, 'Income proof insufficient.', 'income_proof', false).text.text).toBe('The income proof you sent is not enough on its own. Attach this document: Salary slip.')
    expect(word('entry', { en: 'Name', mr: 'नाव' }, 'नाव जुळत नाही.', 'identity_proof', false, 'आधार कार्ड').text.text).toBe('The name on the Aadhaar card does not match your form. Correct this entry in the form: Name.')
  })
  it('a worded copy problem is still understood by the applicant’s page', () => {
    for (const f of (Object.keys(FIELDS) as Field[]).filter(isDocument)) for (const pick of ['readable', 'full'] as const) for (const mr of [false, true])
      expect(decide({ officer: word(pick, none, 'not ok', f, mr).text, service: 'income_certificate', field: f, rules: RULES, today: TODAY }).kind, `${f} ${pick} ${mr}`).toBe('explain')
  })
  it('keeps the exact next step', () => expect(word('document', slip, 'old proof', 'income_proof', true).direct).toEqual({ kind: 'document', detail: slip }))
})
