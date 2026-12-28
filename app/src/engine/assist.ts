import type { ActionId, AssistLayer, AssistResult, Field, L, Rule } from './types'
import { compose, withFindings } from '../reader/compose'
import { removeNames } from './redact-names'
import { norm } from './validate'

/**
 * LAYER A. A small remark reader trained for this project (src/reader), plus the words that signal a copy problem.
 * It runs on this device and sees only the redacted remark and the flagged field. It proposes a reading;
 * validate.ts decides whether anything is shown.
 */

const DEV = '०१२३४५६७८९'
/** Removes amounts, long numbers, references, contact details and names before Layer A runs. */
export function redact(text: string): string {
  return removeNames(text
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[removed]')
    .replace(/(₹|rs\.?|रु\.?)\s*[\d०-९][\d०-९,./-]*/gi, '[removed]')
    .replace(/\b[A-Z]{2,}(?:-[A-Z0-9]+)*-\d+\b/g, '[removed]')
    // A financial year such as 2025-26 is not personal, and the question may need it.
    .replace(new RegExp(`[\\d${DEV}][\\d${DEV}\\s-]{4,}[\\d${DEV}]`, 'g'), x => /^20\d\d-(20)?\d\d$/.test(x) ? x : '[removed]')
    .replace(/\b(?:Shri|SHRI|Smt|SMT|Mr|MR|Mrs|MRS|Ms|MS|Dr|DR)\.?\s+[A-Z][A-Za-z]+(\s+[A-Z][A-Za-z]+)?/g, '[removed]')
    .replace(/(श्रीमती|श्री)\.?\s+\S+(\s+\S+)?/g, '[removed]'))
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

/** Works out what the remark leaves open and writes the question for it. */
function openPoint(remark: string, field: Field): Pick<AssistResult, 'draftQuestion' | 'missing' | 'problem' | 'problems' | 'sure' | 'lines' | 'steps'> {
  const { lines, problem, problems, sure, missing, steps } = compose(remark, field)
  return { problem, problems, sure, missing, steps, lines, draftQuestion: withFindings(lines, steps).draft }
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
