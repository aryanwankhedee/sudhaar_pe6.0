import type { Field, L } from '../engine/types'
import { reply, type Pick, type Reply } from '../engine/replies'
import { SENT, type Paper } from './asks'
import { detailsOf, papersIn } from './compose'
import { readRemark } from './read'
import { scopeOf } from './scope'
import type { ProblemId } from './problems'

/**
 * Help with wording an answer. The officer chooses what the applicant has to do. This only restates the problem
 * the officer has named, in full words, and puts it in front of that choice. It never picks or ranks a correction.
 */
const l = (en: string, mr: string): L => ({ en, mr })
/** The same paper, as the office would call it when writing to the applicant. */
function yours(p: Paper, field: Field): { en: string; mr: string; ob: string } {
  if (p.named) return { en: p.en.replace(/^my /, 'your '), mr: p.mr, ob: p.ob }
  if (field === 'form_entry') return { en: 'your document', mr: 'तुमचे कागदपत्र', ob: 'तुमच्या कागदपत्रा' }
  return { en: field === 'income_proof' ? 'the income proof you sent' : p.en.replace(/^my /, 'your '), mr: p.mr, ob: p.ob }
}
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** What is wrong, in one sentence, from the officer's own words. */
export function fault(words: string, field: Field, pick: Pick, attached = ''): L | undefined {
  if (['readable', 'full', 'signed', 'wait'].includes(pick)) return undefined // these lines already say what is wrong
  if (scopeOf(words, field).kind !== 'plain') return undefined // nothing is stated as wrong unless the officer said so
  // The paper on the application is used only when the officer's own words name none.
  const from = detailsOf(words, field), near = from.named.length ? from : { ...from, p: papersIn(attached)[0] ?? SENT[field] }, p = yours(near.p, field), P = upper(p.en)
  const { problem } = readRemark(words), what = near.surname ? l('surname', 'आडनाव') : l('name', 'नाव')
  const say: Partial<Record<ProblemId, L>> = {
    unreadable: l(`${P} cannot be read.`, `${p.ob}ची प्रत वाचता येत नाही.`), cut_off: l(`${P} is cut off.`, `${p.ob}चे पान कापले आहे.`),
    missing: near.p.named && from.named.length ? l(`${P} is not attached.`, `अर्जासोबत ${p.mr} नाही.`) : l('A document is missing from your application.', 'तुमच्या अर्जात एक कागदपत्र कमी आहे.'),
    date: l(`The date or period on ${p.en} is not right.`, `${p.ob}वरील दिनांक किंवा कालावधी योग्य नाही.`),
    name: from.named.length > 1 ? l(`The ${what.en} is not the same on ${yours(from.named[0], field).en} and ${yours(from.named[1], field).en}.`, `${from.named[0].ob}वरील आणि ${from.named[1].ob}वरील ${what.mr} सारखे नाही.`) : l(`The ${what.en} on ${p.en} does not match your form.`, `${p.ob}वरील ${what.mr} अर्जातील नावाशी जुळत नाही.`),
    person: l(`${P} is in another person’s name.`, `${p.ob}वर दुसऱ्या व्यक्तीचे नाव आहे.`),
    signature: near.stamp && !near.sign ? l(`There is no stamp on ${p.en}.`, `${p.ob}वर शिक्का नाही.`) : near.who?.signs ? l(`${P} is not signed by the ${near.who.en}.`, `${p.ob}वर ${near.who.ob}ची सही नाही.`) : l(`${P} is not signed.`, `${p.ob}वर सही नाही.`),
    type: l(`${P} cannot be accepted.`, `${p.ob}चा स्वीकार करता येत नाही.`), attest: l(`The copy of ${p.en} is not attested.`, `${p.ob}ची प्रत साक्षांकित नाही.`), translate: l(`${P} needs a translation.`, `${p.ob}चे भाषांतर हवे आहे.`),
    format: l(`${P} is not in the right format.`, `${p.ob}चा नमुना योग्य नाही.`), amount: from.named.length ? l(`The income in your form does not match ${p.en}.`, `तुमच्या अर्जातील उत्पन्न ${p.ob}वरील रकमेशी जुळत नाही.`) : l('The income in your form does not match your documents.', 'तुमच्या अर्जातील उत्पन्न कागदपत्रांशी जुळत नाही.'),
    photo: l('Your photo cannot be used.', 'तुमचा फोटो वापरता येत नाही.'),
    vague: pick === 'document' && field !== 'form_entry' ? l(`${P} is not enough on its own.`, `फक्त ${p.mr} पुरेसा पुरावा नाही.`) : undefined,
  }
  return say[problem]
}

/** The officer's choice, with the problem stated first. */
export function word(pick: Pick, detail: L, words: string, field: Field, mr: boolean, attached?: string): Reply {
  const r = reply(pick, detail, mr), f = fault(words, field, pick, attached)
  if (!f) return r
  const reading = l(`${f.en} ${r.text.reading.en}`, `${f.mr} ${r.text.reading.mr}`)
  return { ...r, text: { text: mr ? reading.mr : reading.en, reading } }
}
