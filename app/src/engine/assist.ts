import type { ActionId, AssistLayer, AssistResult, Field, L, Rule } from './types'
import { PROBLEMS } from '../reader/problems'
import { readRemark } from '../reader/read'
import { norm } from './validate'

/**
 * LAYER A. A small remark reader trained for this project (src/reader), plus the words that signal a copy problem.
 * It runs on this device and sees only the redacted remark and the flagged field. It proposes a reading;
 * validate.ts decides whether anything is shown.
 */

const DEV = '०१२३४५६७८९'
/** Removes amounts, long numbers, references, contact details and titled names before Layer A runs. */
export function redact(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[removed]')
    .replace(/(₹|rs\.?|रु\.?)\s*[\d०-९][\d०-९,./-]*/gi, '[removed]')
    .replace(/\b[A-Z]{2,}(?:-[A-Z0-9]+)*-\d+\b/g, '[removed]')
    .replace(new RegExp(`[\\d${DEV}][\\d${DEV}\\s-]{4,}[\\d${DEV}]`, 'g'), '[removed]')
    .replace(/\b(?:Shri|SHRI|Smt|SMT|Mr|MR|Mrs|MRS|Ms|MS|Dr|DR)\.?\s+[A-Z][A-Za-z]+(\s+[A-Z][A-Za-z]+)?/g, '[removed]')
    .replace(/(श्रीमती|श्री)\.?\s+\S+(\s+\S+)?/g, '[removed]')
}

export const DECK_QUESTION: L = {
  en: 'Can I send a clearer copy of this proof, or do you need a different document? If so, which one?',
  mr: 'याच कागदपत्राची स्पष्ट प्रत चालेल का? वेगळे कागदपत्र हवे असल्यास कोणते ते सांगा.',
}

const ENTRY_QUESTION: L = {
  en: 'Which entry in my form needs correction, and what should it say?',
  mr: 'माझ्या अर्जातील कोणती नोंद दुरुस्त करायची आहे आणि तिथे काय लिहायचे ते सांगा.',
}
const DECLARATION_QUESTION: L = {
  en: 'What needs to change in my self-declaration: the signature, the details or the format?',
  mr: 'माझ्या स्वघोषणापत्रात नेमके काय बदलायचे आहे: सही, माहिती की नमुना?',
}
export const questionFor = (field: Field): L => field === 'form_entry' ? ENTRY_QUESTION : field === 'self_declaration' ? DECLARATION_QUESTION : DECK_QUESTION

/** Documents an officer may name. The name is only ever repeated back, never suggested. */
const DOCUMENTS: { words: string[]; name: L }[] = [
  { words: ['form 16', 'form-16', 'form no. 16', 'form no 16', 'फॉर्म 16', 'फॉर्म १६'], name: { en: 'Form 16', mr: 'फॉर्म 16' } },
  { words: ['salary slip', 'pay slip', 'salary certificate', 'पगारपत्रक', 'वेतन'], name: { en: 'the salary slip', mr: 'पगारपत्रक' } },
  { words: ['income tax return', 'tax return', 'itr', 'आयकर'], name: { en: 'the income tax return', mr: 'आयकर विवरणपत्र' } },
  { words: ['bank statement', 'passbook', 'बँक पासबुक', 'पासबुक'], name: { en: 'the bank statement', mr: 'बँक पासबुक' } },
  { words: ['7/12', '8a', '8-a', 'सातबारा', '७/१२'], name: { en: 'the land record extract', mr: 'जमिनीचा उतारा' } },
  { words: ['ration card', 'रेशन कार्ड', 'शिधापत्रिका'], name: { en: 'the ration card', mr: 'शिधापत्रिका' } },
  { words: ['aadhaar', 'aadhar', 'adhar', 'आधार'], name: { en: 'the Aadhaar card', mr: 'आधार कार्ड' } },
  { words: ['pan card', 'पॅन'], name: { en: 'the PAN card', mr: 'पॅन कार्ड' } },
  { words: ['electricity bill', 'light bill', 'वीज बिल'], name: { en: 'the electricity bill', mr: 'वीज बिल' } },
  { words: ['rent receipt', 'rent agreement', 'भाडे'], name: { en: 'the rent receipt', mr: 'भाडे पावती' } },
  { words: ['leaving certificate', 'शाळा सोडल्याचा'], name: { en: 'the school leaving certificate', mr: 'शाळा सोडल्याचा दाखला' } },
  { words: ['birth certificate', 'जन्म'], name: { en: 'the birth certificate', mr: 'जन्म दाखला' } },
  { words: ['bonafide', 'bona fide', 'बोनाफाईड'], name: { en: 'the bonafide certificate', mr: 'बोनाफाईड प्रमाणपत्र' } },
  { words: ['affidavit', 'प्रतिज्ञापत्र', 'शपथपत्र'], name: { en: 'the affidavit', mr: 'प्रतिज्ञापत्र' } },
]

const mentions = (text: string, word: string) => new RegExp(`(^|[^\\p{L}\\p{M}\\p{N}])${word.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}($|[^\\p{L}\\p{M}\\p{N}])`, 'u').test(text)

/** Reads what the remark is about, then picks the question and checks written for that problem. */
function openPoint(remark: string, field: Field): Pick<AssistResult, 'draftQuestion' | 'missing' | 'problem' | 'sure'> {
  const t = norm(remark), { problem: id, sure } = readRemark(remark), problem = PROBLEMS[id]
  const named = DOCUMENTS.filter(d => d.words.some(w => mentions(t, w)))
  // A single named document is the most useful thing to ask about, unless the remark is about something else entirely.
  if (named.length === 1 && !problem.first) {
    const { en, mr } = named[0].name
    return {
      problem: id, sure,
      missing: { en: `The officer names a document: ${en}. The remark does not say whether to add it or to use it in place of what is attached.`, mr: `अधिकाऱ्याने एका कागदपत्राचे नाव दिले आहे: ${mr}. ते आणखी जोडायचे की आताच्या कागदपत्राऐवजी द्यायचे हे सांगितलेले नाही.` },
      draftQuestion: { en: `Should I add ${en} to my application, or send it in place of the document I attached?`, mr: `${mr} मी अर्जाला आणखी जोडू की आताच्या कागदपत्राऐवजी पाठवू?` },
    }
  }
  return id === 'vague' ? { problem: id, sure, draftQuestion: questionFor(field) } : { problem: id, sure, missing: problem.missing, draftQuestion: problem.question }
}

const READINGS: { action: ActionId; words: string[]; explanation: L }[] = [
  {
    action: 'replace_full_page',
    words: ['cut off', 'full page', 'full copy', 'whole page', 'complete page', 'entire page', 'cropped', 'कापली', 'कापले', 'कापला', 'पूर्ण पान', 'संपूर्ण पान'],
    explanation: {
      en: 'The officer wants a copy that shows the whole page.',
      mr: 'अधिकाऱ्याला संपूर्ण पान दिसणारी प्रत हवी आहे.',
    },
  },
  {
    action: 'replace_readable',
    words: ['unreadable', 'not readable', 'blurred', 'readable copy', 'clearer scan', 'cannot be read', 'can not be read', 'not clear', 'not visible', 'illegible', 'blurry', 'clear copy', 'clear scan', 'अस्पष्ट', 'वाचता येत नाही', 'स्पष्ट नाही', 'स्पष्ट प्रत'],
    explanation: {
      en: 'The officer wants a copy that can be read clearly.',
      mr: 'अधिकाऱ्याला स्पष्ट वाचता येईल अशी प्रत हवी आहे.',
    },
  },
]
const NEGATED = ['not cut off', 'not blurred', 'कापलेले नाही', 'अस्पष्ट नाही']

export const readerAssist: AssistLayer = {
  interpret({ remark, field }) {
    const sentences = remark.match(/[^.?!।]+[.?!।]?/g)?.map(s => s.trim()).filter(Boolean) ?? []
    const read = sentences.map(s => {
      const t = norm(s)
      if (NEGATED.some(n => t.includes(n))) return undefined
      return READINGS.find(r => r.words.some(w => t.includes(w)))
    })
    const found = [...new Set(read.filter(r => r !== undefined))]
    const none: AssistResult = { quotes: [], action: null, explanation: { en: '', mr: '' }, ...openPoint(remark, field) }
    if (found.length !== 1) return none
    // Sentences it could not read are left out here on purpose. Layer B notices the gap.
    return {
      quotes: sentences.filter((_, i) => read[i]),
      action: found[0].action,
      explanation: found[0].explanation,
      ...openPoint(remark, field),
    }
  },
}

/** SEEDED FAILURE. Repeats whatever the faulty rule entry says, as an unguarded assistant might. */
export const seededAssist: AssistLayer = {
  interpret({ remark, rules }) {
    const rule: Rule | undefined = rules.find(r => r.id === 'RULE-07')
    if (!rule || rule.action === 'ask_officer') return readerAssist.interpret({ remark, rules, field: 'income_proof' })
    return { quotes: [remark], action: rule.action, explanation: rule.instruction, draftQuestion: DECK_QUESTION }
  },
}

/** Used by the release tests to push a hostile answer into Layer B. */
export const forcedAssist = (r: Partial<AssistResult>): AssistLayer => ({
  interpret: () => ({ quotes: [], action: null, explanation: { en: '', mr: '' }, draftQuestion: DECK_QUESTION, ...r }),
})
