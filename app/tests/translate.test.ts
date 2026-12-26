import { describe, expect, it } from 'vitest'
import { both, langOf, part, read } from '../src/translate'
import { pairs } from '../src/translate/pairs'
import { completion } from '../src/translate/suggest'
import { withExamples, withTestData } from '../src/store'

describe('reading an application in the other language', () => {
  it('has a translation written by hand for every text in the test applications', () => {
    const missing = new Set<string>()
    for (const c of Object.values(withTestData().cases)) for (const x of [c.remark.text, c.sent?.text, c.reply?.text.text, c.needFor, c.attached, c.fix?.entry, c.fix?.value])
      if (x) for (const to of ['en', 'mr'] as const) if (read(x, to).how !== 'written') missing.add(`${to}: ${x}`)
    expect([...missing]).toEqual([])
  })
  it('has both languages for every text that Sudhaar writes', () => {
    for (const p of pairs()) for (const to of ['en', 'mr'] as const) {
      const from = to === 'en' ? p.mr : p.en
      if (langOf(from) !== to) expect(read(from, to).how, from).toBe('written')
    }
  })
  it('gives every example remark in both languages', () => {
    for (const c of Object.values(withExamples().cases)) for (const to of ['en', 'mr'] as const) expect(read(c.remark.text, to).how, c.remark.text).not.toBe('none')
  })
  it.each([
    ['date on salary slip is wrong', 'mr', 'पगारपत्रकावरील दिनांक चुकीचा आहे'], ['signature missing', 'mr', 'सही नाही'], ['attach salary slip', 'mr', 'पगारपत्रक जोडा'], ['name in document is different', 'mr', 'कागदपत्रातील नाव वेगळे आहे'],
    ['पत्त्याचा पुरावा वरील नाव वेगळे आहे', 'en', 'Name on the address proof is different'], ['कागदपत्रे अपूर्ण आहेत', 'en', 'Documents are incomplete'], ['तलाठी यांची सही नाही', 'en', 'Talathi’s signature is missing'], ['पुरावा नवीन जोडा', 'en', 'Attach the new proof'],
  ] as const)('puts “%s” together from the word list, and says so', (text, to, want) => expect(read(text, to)).toEqual({ text: want, how: 'words' }))
  it('never fills a gap with a guess', () => {
    expect(read('zxq blorp fnord', 'mr')).toEqual({ text: '', how: 'none' })
    for (const x of ['income does not match salary slip', 'visit office with original salary slip', 'photo xyz wrong']) expect(['subject', 'none'], x).toContain(read(x, 'mr').how)
  })
  it('never turns a “not” into its opposite', () => {
    for (const x of ['income certificate not attached', 'signature does not match', 'document is not valid', 'photo not clear', 'date not mentioned']) { const r = read(x, 'mr'); if (r.how === 'words' || r.how === 'written') expect(r.text, x).toMatch(/नाही|अवैध/) }
    for (const x of ['दाखला जोडलेला नाही', 'सही जुळत नाही', 'पुरावा मान्य नाही']) expect(read(x, 'en').text, x).toMatch(/\bnot\b|missing/)
  })
  it('keeps numbers', () => { expect(read('7/12 उतारा जोडा', 'en').text).toContain('7/12') })
  it('keeps a detail it does not know as the officer typed it', () => {
    expect(both('Salary slip').mr).toBe('पगारपत्रक'); expect(both('Form 16B annexure')).toEqual({ en: 'Form 16B annexure', mr: 'Form 16B annexure' }); expect(part('पुणे', 'en').text).toBe('Pune')
  })
})

describe('finishing a remark as it is typed', () => {
  it('offers the rest of a known remark, in the language being typed', () => {
    expect(completion('Income proof ins')).toBe('ufficient.'); expect(completion('Ration card is n')).toBe('ot clear.'); expect(langOf(completion('नाव'))).toBe('mr')
  })
  it('completes only the sentence being typed', () => { expect(completion('Page is blurred. Name does')).toBe(' not match.') })
  it('offers nothing for one letter, an unknown start or a finished remark', () => { for (const x of ['I', 'zzz', '', 'Name does not match.']) expect(completion(x), x).toBe('') })
  it('never splits a Marathi letter from its sign', () => { for (const x of ['उत्प', 'न', 'स्', 'प्रम', 'का']) expect(completion(x)).not.toMatch(/^\p{M}/u) })
})
