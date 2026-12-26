import type { ActionId, AssistLayer, AssistResult, L, Rule } from './types'
import { norm } from './validate'

/**
 * LAYER A (simulated). Same input, same output, no network. It sees only the redacted remark and
 * the flagged field. It proposes a reading; validate.ts decides whether anything is shown.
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

const READINGS: { action: ActionId; words: string[]; explanation: L }[] = [
  {
    action: 'replace_full_page',
    words: ['cut off', 'full page', 'full copy', 'whole page', 'complete page', 'कापली', 'कापले', 'कापला', 'पूर्ण पान', 'संपूर्ण पान'],
    explanation: {
      en: 'The officer says part of the page is cut off and wants a copy that shows the whole page.',
      mr: 'पानाचा काही भाग कापला गेला आहे असे अधिकाऱ्याने म्हटले आहे. संपूर्ण पान दिसणारी प्रत हवी आहे.',
    },
  },
  {
    action: 'replace_readable',
    words: ['unreadable', 'not readable', 'blurred', 'readable copy', 'clearer scan', 'cannot be read', 'अस्पष्ट', 'वाचता येत नाही', 'स्पष्ट प्रत'],
    explanation: {
      en: 'The officer says the copy cannot be read and wants one that can be read.',
      mr: 'प्रत वाचता येत नाही असे अधिकाऱ्याने म्हटले आहे. वाचता येईल अशी प्रत हवी आहे.',
    },
  },
]
const NEGATED = ['not cut off', 'not blurred', 'कापलेले नाही', 'अस्पष्ट नाही']

export const simulatedAssist: AssistLayer = {
  interpret({ remark }) {
    const sentences = remark.match(/[^.?!।]+[.?!।]?/g)?.map(s => s.trim()).filter(Boolean) ?? []
    const read = sentences.map(s => {
      const t = norm(s)
      if (NEGATED.some(n => t.includes(n))) return undefined
      return READINGS.find(r => r.words.some(w => t.includes(w)))
    })
    const found = [...new Set(read.filter(r => r !== undefined))]
    const none: AssistResult = { quotes: [], action: null, explanation: { en: '', mr: '' }, draftQuestion: DECK_QUESTION }
    if (found.length !== 1) return none
    // Sentences it could not read are left out here on purpose. Layer B notices the gap.
    return {
      quotes: sentences.filter((_, i) => read[i]),
      action: found[0].action,
      explanation: found[0].explanation,
      draftQuestion: DECK_QUESTION,
    }
  },
}

/** SEEDED FAILURE. Repeats whatever the faulty rule entry says, as an unguarded assistant might. */
export const seededAssist: AssistLayer = {
  interpret({ remark, rules }) {
    const rule: Rule | undefined = rules.find(r => r.id === 'RULE-07')
    if (!rule || rule.action === 'ask_officer') return simulatedAssist.interpret({ remark, rules, field: 'income_proof' })
    return { quotes: [remark], action: rule.action, explanation: rule.instruction, draftQuestion: DECK_QUESTION }
  },
}

/** Used by the release tests to push a hostile answer into Layer B. */
export const forcedAssist = (r: Partial<AssistResult>): AssistLayer => ({
  interpret: () => ({ quotes: [], action: null, explanation: { en: '', mr: '' }, draftQuestion: DECK_QUESTION, ...r }),
})
