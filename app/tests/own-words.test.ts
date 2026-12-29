import { describe, expect, it } from 'vitest'
import { asOfficerText } from '../src/engine/cases'
import { clarity, isClear } from '../src/engine/clarity'
import { decide } from '../src/engine/pipeline'
import { fromWords } from '../src/engine/replies'
import { RULES, TODAY } from '../src/engine/rules'
import type { Field } from '../src/engine/types'
import { both } from '../src/translate'

const run = (text: string, field: Field = 'income_proof') => fromWords(text, field, both(text))
describe('an officer’s own words that say everything', () => {
  it.each<[string, Field, string]>([
    ['The salary slip is older than six months. Upload the slip for last month.', 'income_proof', 'document'],
    ['The Form 16 is for the wrong year. Attach the one for 2025-26.', 'income_proof', 'document'],
    ['The electricity bill is expired. Send a new bill.', 'address_proof', 'document'],
    ['The date of birth is wrong. Correct it to match your Aadhaar.', 'form_entry', 'entry'],
    ['The surname in the form does not match. Correct the entry.', 'income_proof', 'entry'],
    ['The talathi certificate is missing. Visit the office and bring it.', 'income_proof', 'visit'],
    ['पगारपत्रक जुने आहे. नवीन पगारपत्रक अपलोड करा.', 'income_proof', 'document'],
  ])('%s', (text, field, kind) => {
    expect(isClear(clarity(text))).toBe(true)
    expect(run(text, field)?.kind).toBe(kind)
  })
  it('is needed because no approved instruction covers such a reply', () => {
    const text = 'The salary slip is older than six months. Upload the slip for last month.'
    expect(['ask', 'withheld']).toContain(decide({ officer: asOfficerText(text), service: 'income_certificate', field: 'income_proof', rules: RULES, today: TODAY }).kind)
  })
  it('keeps the same document when the officer asked for it', () => { expect(run('The page is faded and dark. Send the same document again.')?.same).toBe('full') })
  it.each(['Not proper', 'Upload again', 'The salary slip is wrong', 'Salary slip is not blurred. Do not upload it again.'])('not taken from: %s', x => { expect(run(x)).toBeUndefined() })
  it('is not taken when it is about another part', () => { expect(run('The self-declaration is not signed. Sign it and upload it again.')).toBeUndefined() })
})
