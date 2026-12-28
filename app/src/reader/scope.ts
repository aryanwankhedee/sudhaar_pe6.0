import type { Field, L } from '../engine/types'
import { papersIn, WRITTEN } from './compose.ts'

/**
 * What each part of a remark is doing, worked out before anything is explained. "Not blurred" and "do not upload it
 * again" contain the same words as a real fault, so they are set aside here instead of being read as one.
 * Word patterns only. When the meaning is not certain the answer is 'unclear', and nothing is explained.
 */
export type Scope =
  | { kind: 'plain' }
  /** Some of it says things are in order. Only this text is about a problem. */
  | { kind: 'part'; text: string }
  /** The problem is in another part of the application than the one the remark is filed under. */
  | { kind: 'elsewhere'; field: Field }
  | { kind: 'unclear' }

const CLAUSE = /[.;,!?।\n]+\s*|\s+(?:but|however|and|also|पण|परंतु|मात्र|आणि|तसेच)\s+/iu
const FAULT = String.raw`blurr?ed|blurr?y|cut[ -]?off|cropped|unclear|unreadable|illegible|faint|dark|damaged|expired|wrong|incorrect|incomplete|missing|a problem`
const NOT_A_FAULT = [
  new RegExp(String.raw`\b(?:not|isn['’]?t|aren['’]?t|never)\s+(?:at all\s+|too\s+)?(?:${FAULT})\b`, 'i'),
  /\b(?:no|nothing)\s+(?:\w+\s+){0,2}?(?:correction|change|changes|action|problem|issue|error|mistake|objection|replacement|correct|wrong|re-?upload)\b/i,
  /(?:अस्पष्ट|धूसर|अंधुक|कापल\S*|चुकीच\S*|चूक|खराब|अपूर्ण|हरकत|अडचण|blur\S*|unclear)\s+(?:नाही|नाहीत|नसून)/iu,
  /(?:दुरुस्ती|बदल|बदलण्या|पाठवण्या|पाठविण्या|जोडण्या|अपलोड)\S*\s+(?:करण्याची\s+)?(?:गरज|आवश्यकता)\s+नाही/iu,
]
const FINE = [
  /\b(?:is|are|was|were|looks?|seems?|found)\s+(?:all\s+|very\s+|quite\s+|now\s+|already\s+)?(?:clear|readable|legible|fine|good|ok|okay|valid|correct|accepted|acceptable|visible|verified|in order|complete)\b/i,
  /\b(?:ok|okay|verified|accepted)$/i,
  /(?:^|\s)(?:स्पष्ट|योग्य|बरोबर|ठीक|वैध|मान्य|वाचनीय|पूर्ण|clear|ok|valid|correct|fine)\s+(?:आहे|आहेत|दिसते|दिसतो|दिसतात)/iu,
]
/** "Make sure the scan is clear" asks for something. It does not say the scan is clear. */
const ASKS = /\b(?:not|no|never|cannot|can['’]?t|n['’]t|hardly|barely|partly|only|ensure|make sure|should|must|need|needs|until|unless|if|whether|so that|check|when|which)\b|नाही|हवी|हवा|हवे|पाहिजे|असाव|खात्री|जर\s|तर\s/iu
const STOP = [
  /\b(?:do not|don['’]?t|donot|need not|no need to|not required to|should not|must not|not necessary to)\s+(?:\w+\s+){0,2}?(?:be\s+)?(?:re-?)?(?:upload|send|sent|replace|attach|submit|change|scan)/i,
  /(?:अपलोड|पाठव|पाठवू|बदल|जोड|सादर|upload|send|replace|attach|submit)\S*\s*(?:करू\s*)?(?:नका|नये|नयेत)/iu,
]
/** "Do not send a photocopy" says which kind of copy is wanted, so it is still a request. */
const KIND = /photo ?cop|xerox|screenshot|black and white|b&w|blur|unclear|dark|\bold\b|expired|wrong|incomplete|cropped|cut|same|झेरॉक्स|छायाप्रत|अस्पष्ट|धूसर|जुन|चुकीच|अपूर्ण|त्याच|तेच/iu
const FILLER = /^(?:please|kindly|thanks?|thank you|sir|madam|ok|okay|note|again|कृपया|धन्यवाद|पुन्हा|\[removed\]|\s)+$/iu

/** Only the full name of a part counts. A single paper, such as a ration card, can prove more than one thing. */
const NAMED: [Field, RegExp][] = [
  ['income_proof', /\bincome (?:proof|document)|proof of income|उत्पन्नाच\S*\s+(?:पुराव\S*|कागद\S*)/iu],
  ['address_proof', /\b(?:address|residence) (?:proof|document)|proof of (?:address|residence)|(?:पत्त्याच|रहिवासाच|रहिवासी)\S*\s+(?:पुराव\S*|कागद\S*)/iu],
  ['identity_proof', /\b(?:identity|id) (?:proof|document)|proof of identity|ओळखीच\S*\s+(?:पुराव\S*|कागद\S*)/iu],
  ['age_proof', /\bage (?:proof|document)|proof of age|वयाच\S*\s+(?:पुराव\S*|कागद\S*)/iu],
  ['self_declaration', /self[ -]?declaration|स्वघोषणा\S*|स्वयंघोषणा\S*/iu],
]
const namedIn = (text: string) => NAMED.filter(([, re]) => re.test(text)).map(([f]) => f)
/** Two parts that disagree with each other are one problem, not two. */
const BETWEEN = /match|differ|mismatch|same as|जुळ|वेगळ|तफावत/iu

export function scopeOf(remark: string, field: Field): Scope {
  const text = remark.normalize('NFC'), clauses = text.split(CLAUSE).map(x => x?.trim()).filter(x => !!x && !FILLER.test(x))
  const stop = clauses.filter(x => STOP.some(p => p.test(x)) && !KIND.test(x))
  const fine = clauses.filter(x => !stop.includes(x) && (NOT_A_FAULT.some(p => p.test(x)) || (FINE.some(p => p.test(x)) && !ASKS.test(x))))
  const left = clauses.filter(x => !stop.includes(x) && !fine.includes(x))
  if (field !== 'form_entry' && !BETWEEN.test(text)) {
    const cleared = fine.flatMap(namedIn), faulty = [...new Set(left.flatMap(namedIn))].filter(f => !cleared.includes(f))
    if (faulty.length === 1 && faulty[0] !== field) return { kind: 'elsewhere', field: faulty[0] }
    if (faulty.length > 1) return { kind: 'unclear' }
  }
  if (!stop.length && !fine.length) return { kind: 'plain' }
  // Told to change something and told not to, or told only that all is well.
  if (stop.length || !left.length) return { kind: 'unclear' }
  const rest = left.join('. ')
  // "The scan is clear. Upload again." leaves a request with nothing to apply it to.
  return /^(?:\W|re-?upload|upload|send|submit|attach|it|again|a|new|copy|the|please|पुन्हा|अपलोड|पाठवा|करा|नवीन|प्रत|कृपया)+$/iu.test(rest) && !papersIn(rest).length ? { kind: 'unclear' } : { kind: 'part', text: rest }
}

const PART: Partial<Record<Field, L>> = {
  income_proof: { en: 'income proof', mr: 'उत्पन्नाचा पुरावा' }, address_proof: { en: 'proof of address', mr: 'पत्त्याचा पुरावा' }, identity_proof: { en: 'proof of identity', mr: 'ओळखीचा पुरावा' },
  age_proof: { en: 'age proof', mr: 'वयाचा पुरावा' }, self_declaration: { en: 'self-declaration', mr: 'स्वघोषणापत्र' },
}
/** What the applicant is told, and the question that goes with it, when nothing may be explained. */
export function plainAsk(x: Exclude<Scope, { kind: 'plain' | 'part' }>): { missing: L; draft: L } {
  if (x.kind === 'unclear') return {
    missing: { en: 'We can’t tell what needs changing. Please ask the officer.', mr: 'नेमके काय बदलायचे ते समजत नाही. कृपया अधिकाऱ्याला विचारा.' },
    draft: { en: 'Which document, if any, needs a change? What should I correct?', mr: 'कोणत्याही कागदपत्रात बदल हवा आहे का? असल्यास कोणते आणि काय दुरुस्त करू?' },
  }
  const p = PART[x.field]!
  return {
    missing: { en: `The officer’s words are about your ${p.en}, not the document marked here.`, mr: `अधिकाऱ्याचा शेरा इथे खूण केलेल्या कागदपत्राबद्दल नाही. तो दुसऱ्या भागाबद्दल आहे: ${p.mr}.` },
    draft: { en: `Is my ${p.en} the document that needs a change? What should I correct?`, mr: `बदल याच कागदपत्रात हवा आहे का: ${p.mr}? काय दुरुस्त करू?` },
  }
}
for (const x of [{ kind: 'unclear' }, ...Object.keys(PART).map(field => ({ kind: 'elsewhere', field }))] as Parameters<typeof plainAsk>[0][]) { const { draft } = plainAsk(x); WRITTEN.set(draft.en, draft); WRITTEN.set(draft.mr, draft) }
