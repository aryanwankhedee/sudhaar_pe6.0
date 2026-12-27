import { describe, expect, it } from 'vitest'
import { initial, outcomeFor, reduce, withExamples, withOffice, type Action, type State } from '../src/store'
import { asOfficerText } from '../src/engine/cases'
import { draftFor } from '../src/flows'
import { MADE_UP, SERVICES } from '../src/portal/facts'

const run = (s: State, ...all: Action[]) => all.reduce(reduce, s)
const start = () => withExamples(initial())

describe('the portal', () => {
  it('opens with three examples, and none waits at the office', () => {
    const s = start()
    expect(Object.values(s.cases).map(c => c.ref)).toEqual(['IC-104', 'IC-105', 'IC-106'])
    expect(Object.values(s.cases).filter(withOffice)).toHaveLength(0)
    expect(SERVICES.find(x => x.id === 'income')!.days).toBe(15)
  })

  it('takes a new application to the office, where the first return names the part and opens the file for correction', () => {
    const a = run(start(), { t: 'apply', form: MADE_UP.en }), id = a.scenario!
    expect(a.cases[id]).toMatchObject({ stage: 'resubmitted', returns: 0, field: 'income_proof' })
    expect(withOffice(a.cases[id])).toBe(true)
    const b = run(a, { t: 'sendBack', id, remark: asOfficerText('Address proof not proper'), field: 'address_proof' })
    expect(b.cases[id]).toMatchObject({ stage: 'returned', returns: 1, field: 'address_proof', attached: 'Ration card' })
    expect(outcomeFor(b, id).kind).toBe('ask')
  })

  it('uses what the applicant saw only to sharpen the question', () => {
    const s = start(), ask = (n: State) => draftFor(n, 'unclear')!.en
    expect(s.cases.unclear.seems).toBeUndefined()
    const plain = ask(s), fine = run(s, { t: 'seems', id: 'unclear', as: 'fine' }), found = run(fine, { t: 'seems', id: 'unclear', as: 'found' })
    expect(ask(fine)).toBe(`My copy looks clear to me.\n${plain}`)
    expect(ask(found)).toMatch(/hard to read/)
    expect(ask(found)).not.toMatch(/looks clear/)
    expect(ask(run(found, { t: 'seems', id: 'unclear', as: 'unsure' }))).toBe(plain)
  })

  it('keeps an edited question when the applicant changes their answer', () => {
    const s = run(start(), { t: 'draft', id: 'unclear', lang: 'en', text: 'My own words' }, { t: 'seems', id: 'unclear', as: 'fine' })
    expect(s.cases.unclear.draft.en).toBe('My copy looks clear to me.\nMy own words')
    expect(run(s, { t: 'seems', id: 'unclear', as: 'unsure' }).cases.unclear.draft.en).toBe('My own words')
  })

  it('sends a question once, however often the button is pressed', () => {
    const send: Action = { t: 'send', id: 'unclear', text: 'Which one?', edited: false }, s = run(start(), send, send)
    expect(s.cases.unclear.stage).toBe('sent')
    expect(s.cases.unclear.timeline.filter(e => e.text.en.startsWith('Question sent'))).toHaveLength(1)
  })

  it('gives the person who reported wrong advice a safe next step, but only after the advice is switched off', () => {
    const text = asOfficerText('You do not need to buy anything for this application.'), direct = { kind: 'document' as const, detail: { en: 'the same document', mr: 'तेच कागदपत्र' } }
    const a = run(start(), { t: 'report', id: 'seeded', viaOperator: false }), ref = a.cases.seeded.reviewRef!
    expect(run(a, { t: 'settle', ref, text, direct }).cases.seeded.stage).toBe('returned')
    const b = run(a, { t: 'incident', ref, do: 'review' }, { t: 'incident', ref, do: 'disable' }, { t: 'settle', ref, text, direct })
    expect(b.cases.seeded).toMatchObject({ stage: 'replied', reply: { direct } })
    const c = run(b, { t: 'pick', id: 'seeded', page: 'full' }, { t: 'resubmit', id: 'seeded' })
    expect(c.cases.seeded.stage).toBe('resubmitted')
    expect(c.cases.seeded.receipt).toMatch(/^RCPT-/)
  })
})
