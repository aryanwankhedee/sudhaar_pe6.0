import type { ActionId, AssistLayer, AssistResult, Field, L, Rule } from './types'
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

/** Remarks that raise a subject without saying what to do. Each gets a question about exactly the open point. */
const TOPICS: { words: string[]; missing: L; question: L }[] = [
  {
    words: ['talathi', 'circle officer', 'enquiry', 'inquiry', 'तलाठी', 'मंडळ अधिकारी', 'चौकशी'],
    missing: { en: 'The officer mentions a local report or enquiry. The remark does not say who has to arrange it.', mr: 'अधिकाऱ्याने स्थानिक अहवाल किंवा चौकशीचा उल्लेख केला आहे. ते कोणी करायचे हे शेऱ्यात सांगितलेले नाही.' },
    question: { en: 'Do I need to get this report myself and attach it, or will your office arrange it?', mr: 'हा अहवाल मी स्वतः आणून जोडायचा आहे की तुमचे कार्यालय तो मागवेल?' },
  },
  {
    words: ['visit', 'in person', 'come to', 'contact the office', 'contact office', 'report to', 'original', 'कार्यालयात', 'प्रत्यक्ष', 'भेट', 'मूळ'],
    missing: { en: 'The officer mentions an office visit or original papers. The remark does not say what to bring, or whether this can be done online.', mr: 'अधिकाऱ्याने कार्यालयात येण्याचा किंवा मूळ कागदपत्रांचा उल्लेख केला आहे. काय आणायचे किंवा हे ऑनलाइन होईल का ते सांगितलेले नाही.' },
    question: { en: 'Can I send this online instead of visiting? If I must come, what should I bring?', mr: 'कार्यालयात न येता हे ऑनलाइन पाठवता येईल का? यावेच लागले तर सोबत काय आणू?' },
  },
  {
    words: ['name', 'spelling', 'नाव', 'नावात'],
    missing: { en: 'The remark is about a name. It does not say which document or entry has the wrong one.', mr: 'शेरा नावाबद्दल आहे. कोणत्या कागदपत्रात किंवा नोंदीत नाव चुकले आहे ते सांगितलेले नाही.' },
    question: { en: 'Where does the name not match, and what should I send to correct it?', mr: 'नाव नेमके कुठे जुळत नाही आणि ते दुरुस्त करण्यासाठी काय पाठवू?' },
  },
  {
    words: ['financial year', 'current year', 'previous year', 'last year', 'latest', 'outdated', 'old document', 'old proof', 'recent', 'old', 'expired', 'validity', 'आर्थिक वर्ष', 'वर्षाचा', 'वर्षाचे', 'जुना', 'जुने', 'जुनी'],
    missing: { en: 'The remark is about the period the proof covers. It does not say which year is needed.', mr: 'शेरा पुराव्याच्या कालावधीबद्दल आहे. कोणत्या वर्षाचा पुरावा हवा ते सांगितलेले नाही.' },
    question: { en: 'Which financial year should this proof cover, and is the same kind of document fine?', mr: 'हा पुरावा कोणत्या आर्थिक वर्षाचा हवा आहे आणि याच प्रकारचे कागदपत्र चालेल का?' },
  },
  {
    words: ['amount', 'figure', 'income mismatch', 'income does not match', 'income not matching', 'mismatch', 'does not match', 'not match', 'not matching', 'रक्कम', 'जुळत नाही', 'तफावत'],
    missing: { en: 'The officer found a difference. The remark does not say which entry and which document disagree.', mr: 'अधिकाऱ्याला फरक आढळला आहे. कोणती नोंद आणि कोणते कागदपत्र जुळत नाही ते सांगितलेले नाही.' },
    question: { en: 'Which entry does not match, and which document should it agree with?', mr: 'कोणती नोंद जुळत नाही आणि ती कोणत्या कागदपत्राप्रमाणे असायला हवी?' },
  },
  {
    words: ['sign', 'signature', 'signed', 'stamp', 'seal', 'सही', 'स्वाक्षरी', 'शिक्का'],
    missing: { en: 'The remark is about a signature or stamp. It does not say on which paper, or whose.', mr: 'शेरा सही किंवा शिक्क्याबद्दल आहे. कोणत्या कागदावर आणि कोणाची सही हवी ते सांगितलेले नाही.' },
    question: { en: 'Which paper needs the signature or stamp, and who should sign it?', mr: 'कोणत्या कागदावर सही किंवा शिक्का हवा आहे आणि तो कोणाचा असावा?' },
  },
  {
    words: ['missing', 'not attached', 'not uploaded', 'incomplete', 'attach', 'upload', 'जोडलेले नाही', 'जोडले नाही', 'अपूर्ण', 'जोडा'],
    missing: { en: 'The officer says something is missing or has to be attached. The remark does not name it.', mr: 'काहीतरी कमी आहे किंवा जोडायचे आहे असे अधिकाऱ्याने म्हटले आहे. ते काय आहे हे सांगितलेले नाही.' },
    question: { en: 'Which document is missing? Please give its exact name.', mr: 'कोणते कागदपत्र कमी आहे? कृपया त्याचे नेमके नाव सांगा.' },
  },
]
const mentions = (text: string, word: string) => new RegExp(`(^|[^\\p{L}\\p{M}\\p{N}])${word.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}($|[^\\p{L}\\p{M}\\p{N}])`, 'u').test(text)

/** Finds the open point in a remark that gives no correction Sudhaar can match to a rule. */
function openPoint(remark: string, field: Field): Pick<AssistResult, 'draftQuestion' | 'missing'> {
  const t = norm(remark)
  const topic = TOPICS.find(x => x.words.some(w => mentions(t, w)))
  const named = DOCUMENTS.filter(d => d.words.some(w => mentions(t, w)))
  // A single named document is the most useful thing to ask about, unless the remark is about a report or a visit.
  if (named.length === 1 && !(topic && TOPICS.indexOf(topic) < 4)) {
    const { en, mr } = named[0].name
    return {
      missing: { en: `The officer names a document: ${en}. The remark does not say whether to add it or to use it in place of what is attached.`, mr: `अधिकाऱ्याने एका कागदपत्राचे नाव दिले आहे: ${mr}. ते आणखी जोडायचे की आताच्या कागदपत्राऐवजी द्यायचे हे सांगितलेले नाही.` },
      draftQuestion: { en: `Should I add ${en} to my application, or send it in place of the document I attached?`, mr: `${mr} मी अर्जाला आणखी जोडू की आताच्या कागदपत्राऐवजी पाठवू?` },
    }
  }
  return topic ? { missing: topic.missing, draftQuestion: topic.question } : { draftQuestion: questionFor(field) }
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

export const simulatedAssist: AssistLayer = {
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
    if (!rule || rule.action === 'ask_officer') return simulatedAssist.interpret({ remark, rules, field: 'income_proof' })
    return { quotes: [remark], action: rule.action, explanation: rule.instruction, draftQuestion: DECK_QUESTION }
  },
}

/** Used by the release tests to push a hostile answer into Layer B. */
export const forcedAssist = (r: Partial<AssistResult>): AssistLayer => ({
  interpret: () => ({ quotes: [], action: null, explanation: { en: '', mr: '' }, draftQuestion: DECK_QUESTION, ...r }),
})
