import type { Field } from './types'
import { norm } from './validate'

/**
 * Three plain questions about an officer's draft: which paper, what is wrong, what to do.
 * Word lists only. It never rewrites the officer's words and never stops them being sent.
 */
export interface Clarity { which: boolean; wrong: boolean; todo: boolean }

const WHICH = ['same document', 'same page', 'same proof', 'page', 'signature', 'entry', 'self-declaration', 'aadhaar', 'aadhar', 'pan card', 'ration card', 'voter', 'licence', 'passport', 'bill', 'salary slip', 'form 16', 'tax return', 'itr', 'passbook', 'bank statement', '7/12', '8a', 'leaving certificate', 'birth certificate', 'bonafide', 'talathi', 'date of birth', 'surname', 'first name', 'annual income', 'rent receipt', 'photo',
  'त्याच', 'तेच', 'पान', 'सही', 'नोंद', 'स्वघोषणापत्र', 'आधार', 'पॅन', 'शिधापत्रिका', 'पासबुक', 'पगारपत्रक', 'सातबारा', 'दाखला', 'तलाठी', 'जन्मतारीख', 'आडनाव', 'फॉर्म 16']
const WRONG = ['cut off', 'blurred', 'blurry', 'unreadable', 'cannot be read', 'not clear', 'not visible', 'dark', 'expired', 'older than', 'last year', 'previous year', 'not signed', 'unsigned', 'missing', 'not attached', 'does not match', 'not match', 'differs', 'different from', 'blank', 'wrong', 'spelt', 'spelled', 'covers', 'only shows', 'full page', 'readable', 'signed',
  'कापल', 'अस्पष्ट', 'वाचता येत नाही', 'दिसत नाही', 'जुना', 'जुने', 'सही नाही', 'जोडलेले नाही', 'जोडला नाही', 'जुळत नाही', 'वेगळे आहे', 'वेगळा आहे', 'चुकीच', 'कोरे', 'पूर्ण पान', 'स्पष्ट प्रत']
const TODO = ['upload', 'send', 'attach', 'sign ', 'correct ', 'change ', 'bring', 'visit', 'replace', 'write', 'enter', 'submit', 'give', 'add ', 'do not need to do anything',
  'पाठवा', 'अपलोड', 'जोडा', 'सही करा', 'दुरुस्त करा', 'बदला', 'आणा', 'या ', 'लिहा', 'द्या', 'सादर करा']

export function clarity(text: string): Clarity {
  const t = `${norm(text)} `, has = (list: string[]) => list.some(w => t.includes(w))
  return { which: has(WHICH), wrong: has(WRONG), todo: has(TODO) }
}
export const isClear = (c: Clarity) => c.which && c.wrong && c.todo

/** The part of the application a remark names in so many words. Null when it names none, so nobody is told a guess. */
const NAMES: [Field, string[]][] = [
  ['self_declaration', ['self declaration', 'self-declaration', 'selfdeclaration', 'स्वघोषणा', 'स्वयंघोषणा']],
  ['identity_proof', ['identity', 'id proof', 'aadhaar', 'aadhar', 'adhar', 'pan card', 'voter', 'ओळख', 'आधार', 'मतदार', 'पॅन']],
  ['address_proof', ['address', 'residence', 'domicile', 'ration card', 'electricity bill', 'light bill', 'rent receipt', 'पत्त', 'रहिवा', 'शिधापत्रिका', 'वीज बिल']],
  ['age_proof', ['age proof', 'date of birth', 'birth certificate', 'leaving certificate', 'लिव्हिंग', 'जन्म', 'वयाचा', 'शाळा सोडल्या']],
  ['form_entry', ['in the form', 'form entry', 'spelling', 'अर्जातील', 'स्पेलिंग', 'नोंद']],
  ['income_proof', ['income', 'salary', 'form 16', 'itr', 'tax return', 'talathi', '7/12', 'उत्पन्न', 'पगार', 'तलाठी', 'सातबारा', 'फॉर्म 16']],
]
export function fieldOf(text: string): Field | null {
  const t = norm(text)
  return NAMES.find(([, words]) => words.some(w => t.includes(w)))?.[0] ?? null
}
