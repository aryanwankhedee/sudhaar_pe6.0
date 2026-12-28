// Faults found in review: words read the wrong way round, names reaching the reader, and a wrong document getting a receipt.
import { beforeAll, describe, expect, it } from 'vitest'
import { redact } from '../src/engine/assist'
import { asOfficerText } from '../src/engine/cases'
import { decide } from '../src/engine/pipeline'
import { RULES, TODAY } from '../src/engine/rules'
import type { Direct, Field, Outcome } from '../src/engine/types'
import { REAL_REMARKS } from '../src/data/remarks'
import { scopeOf } from '../src/reader/scope'
import { correctionFor, initial, reduce, withExamples, type Action, type State } from '../src/store'

const at = (text: string, field: Field = 'income_proof'): Outcome => decide({ officer: asOfficerText(text), service: 'income_certificate', field, rules: RULES, today: TODAY })
const said = (o: Outcome) => o.kind === 'ask' ? `${o.missing.en} ${o.draft.en} ${o.missing.mr} ${o.draft.mr}` : ''
/** Nothing is described as a fault and no new copy is offered. */
const neutral = (text: string) => { const o = at(text); expect(o.kind, text).toBe('ask'); expect(said(o), text).not.toMatch(/cannot be read|clearer|missing|full page|replace|again|स्पष्ट प्रत|वाचता येत|पुन्हा/) }

describe('what a remark says is in order is never read as a fault', () => {
  it.each(['The scan is not blurred. Do not replace it.', 'स्कॅन अस्पष्ट नाही. पुन्हा अपलोड करू नका.', 'Income proof is clear. Please do not upload it again.', 'उत्पन्नाचा पुरावा स्पष्ट आहे. पुन्हा पाठवू नका.',
    'Scan clear आहे, पुन्हा upload करू नका', 'No correction needed.', 'दुरुस्तीची गरज नाही.', 'Page isn’t cut off, no need to re-upload', 'The scan is clear. Upload again.'])('%s', neutral)
  it('two instructions that disagree are not followed', () => { neutral('Upload a new copy. Do not upload again.'); expect(at('The page is cut off. Do not upload it again.')).toMatchObject({ kind: 'ask', unread: true }) })
  it('keeps the real fault when only part is in order', () => { const o = at('Income proof is fine but date is old'); expect(o).toMatchObject({ kind: 'ask', problem: 'date' }) })
  it('"not readable" and "make sure it is clear" are still requests', () => {
    for (const x of ['The page is not readable.', 'पान वाचता येत नाही.', 'Scan is not clear, upload again']) expect(at(x), x).toMatchObject({ kind: 'explain', rule: { action: 'replace_readable' } })
    for (const x of ['Ensure the scan is clear', 'Do not send a photocopy. Send the original.', 'Income proof is not valid.', 'The document is not signed.', 'सही स्पष्ट नाही']) expect(scopeOf(x, 'income_proof').kind, x).toBe('plain')
  })
})

describe('a remark about another document', () => {
  it('is pointed out, and nothing is asked about the one marked here', () => {
    for (const x of ['Income proof is valid. Address proof is unreadable.', 'पत्त्याचा पुरावा अस्पष्ट आहे.']) { const o = at(x); expect(said(o), x).toContain('proof of address'); expect(said(o), x).not.toMatch(/income proof|clearer/) }
  })
  it('two documents in one sentence are not guessed at', () => expect(at('Income proof and address proof unreadable')).toMatchObject({ kind: 'ask', unread: true }))
  it('leaves every published remark as it was', () => { for (const r of REAL_REMARKS) expect(scopeOf(r.text, r.field).kind, r.text).toBe('plain') })
})

describe('the inputs that already worked still do', () => {
  it('neutral question, full page and fixed code', () => {
    expect(said(at('Income proof insufficient.'))).toContain('clearer copy of this proof, or do you need a different document')
    expect(at('Bottom edge cut off. Send the full page.')).toMatchObject({ kind: 'explain', rule: { action: 'replace_full_page' } })
    expect(at('C01: Unreadable scan')).toMatchObject({ kind: 'rule', aiUsed: false })
  })
  it('an expired source, a missing rule and a spelling mistake give no instruction', () => { expect(at('C07: Attachment needs correction').kind).toBe('withheld'); expect(at('C99: Something').kind).toBe('ask'); expect(at('Scan is blury').kind).toBe('ask') })
})

describe('names', () => {
  it.each([['Priya Example, income proof insufficient.', /Priya|Example/], ['Asha More, income proof insufficient.', /Asha|More/], ['Income proof of Ramesh Patil is unreadable', /Ramesh|Patil/], ['प्रिया शिंदे, पुरावा अपुरा', /प्रिया|शिंदे/],
    ['रमेश यादव यांचा पुरावा अपुरा', /रमेश|यादव/], ['ramesh patil proof not clear', /ramesh|patil/], ['Priya शिंदे 98765 43210 proof missing', /शिंदे|98765/], ['Sunita, page cut off', /Sunita/]])('%s', (x, name) => expect(redact(x)).not.toMatch(name))
  it('ordinary remarks are left alone', () => {
    for (const x of ['Salary Slip Not Clear', 'INCOME PROOF NOT CLEAR', 'Bank Of Maharashtra passbook missing', 'अर्जदार यांचा पुरावा अपुरा', 'तलाठी यांचा दाखला जोडा', ...REAL_REMARKS.map(r => r.text).filter(x => !/\d{4}|rs|₹/i.test(x))]) expect(redact(x), x).toBe(x)
  })
})

describe('a wrong document never gets a receipt', () => {
  const run = (s: State, ...a: Action[]) => a.reduce(reduce, s)
  let sent: State
  const reply: Direct = { kind: 'document', detail: { en: 'the same document', mr: 'तेच कागदपत्र' }, same: 'full' }
  beforeAll(() => {
    const s = run(withExamples(initial()), { t: 'report', id: 'seeded', viaOperator: false }), ref = s.incidents[0].ref
    sent = run(s, { t: 'incident', ref, do: 'review' }, { t: 'incident', ref, do: 'disable' }, { t: 'settle', ref, text: asOfficerText('Upload a copy that shows the full page of the same document.'), direct: reply })
  })
  it('after a review reply', () => {
    const wrong = run(sent, { t: 'pick', id: 'seeded', page: 'other' }), after = run(wrong, { t: 'resubmit', id: 'seeded' })
    expect(correctionFor(wrong, 'seeded')).toMatchObject({ wrongDocument: true, ready: false }); expect(after).toBe(wrong); expect(after.cases.seeded.receipt).toBeUndefined()
  })
  it('the right one gets exactly one receipt', () => {
    const once = run(sent, { t: 'pick', id: 'seeded', page: 'full' }, { t: 'resubmit', id: 'seeded' }), twice = run(once, { t: 'resubmit', id: 'seeded' })
    expect(once.cases.seeded).toMatchObject({ stage: 'resubmitted' }); expect(twice).toBe(once)
  })
  it('a different document is still accepted when the office asks for one', () => {
    const other: Direct = { kind: 'document', detail: { en: 'Form 16', mr: 'फॉर्म 16' } }
    const s = run(withExamples(initial()), { t: 'send', id: 'unclear', text: 'Which one?', edited: true }, { t: 'answer', id: 'unclear', text: asOfficerText('Attach this document: Form 16.'), direct: other }, { t: 'pick', id: 'unclear', page: 'other' }, { t: 'resubmit', id: 'unclear' })
    expect(s.cases.unclear.receipt).toBeTruthy()
  })
})

describe('changing who is looking', () => {
  const run = (s: State, ...a: Action[]) => a.reduce(reduce, s)
  it('opens side by side on the application the citizen had open, and goes back to it', () => {
    const s = run(withExamples(initial()), { t: 'scenario', id: 'unclear' }, { t: 'go', route: 'together' })
    expect(s.panes.phone).toMatchObject({ route: 'application', scenario: 'unclear' })
    expect(run(s, { t: 'citizen' })).toMatchObject({ route: 'application', scenario: 'unclear' })
    expect(run(s, { t: 'go', route: 'office' }, { t: 'citizen' })).toMatchObject({ route: 'application', scenario: 'unclear' })
  })
})
