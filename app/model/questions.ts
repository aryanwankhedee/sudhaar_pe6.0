import { ROWS } from '../src/data/rows.ts'
import type { AskId } from '../src/reader/asks.ts'
import type { ProblemId } from '../src/reader/problems.ts'
import type { Field } from '../src/engine/types.ts'

/**
 * Training data for the question model: which details a remark leaves open.
 * 1. ANSWERS reads it off the officers' answers in the 120 made-up applications. If the office had to reply with a
 *    period, the question should have asked for one.
 * 2. OPEN marks the training phrases by hand, by the words in them.
 * 3. MORE adds longer remarks, written for this.
 */
export const ANSWERS: { text: string; field: Field; asks: AskId[]; n: number }[] = ROWS.flatMap(r => {
  if (!r.answers) return []
  const share = r.n / r.answers.length
  return r.answers.map(([pick, detail]) => {
    const d = detail?.en ?? ''
    const asks: AskId[] = pick === 'readable' ? ['copy_or_other'] : pick === 'full' ? ['full', 'copy_or_other'] : pick === 'signed' ? ['who_signs'] : pick === 'wait' ? ['who_arranges']
      : pick === 'entry' ? (d.includes('income') ? ['figure'] : ['where_name', 'spelling']) : /2025-26/.test(d) ? ['period', 'copy_or_other'] : /this year/.test(d) ? ['fresh', 'period'] : /both spellings/.test(d) ? ['link', 'where_name'] : ['which_doc', 'accepted', 'copy_or_other']
    return { text: r.remark, field: r.field, asks, n: Math.max(1, Math.round(share)) }
  })
})

/** For each kind, the first line whose words appear in the phrase says what is still open. The last line is for the rest. */
export const OPEN: Record<ProblemId, [RegExp, AskId[]][]> = {
  unreadable: [[/open|loading/, ['opened']], [/^(upload|send)|needed|जोडा/, ['copy_or_other']], [/./, ['copy_or_other', 'part']]],
  cut_off: [[/full|whole|complete|पूर्ण/, ['full', 'pages']], [/./, ['part', 'full']]],
  missing: [[/^(please attach|attach|upload|kindly|submit|provide)|should be|जोडा|सादर/, ['which_doc', 'period']], [/incomplete|some|all|necessary|अपूर्ण|कमी/, ['which_doc']], [/./, ['opened', 'which_doc']]],
  date: [[/missing|empty|unclear|seen|दिसत/, ['date_seen']], [/validity|expired|passed|वैधता/, ['fresh', 'which_date']], [/year|latest|recent|period|old|outdated|वर्ष|जुन|नवीन/, ['period', 'fresh']], [/./, ['which_date', 'period']]],
  name: [[/missing|full name|mentioned|no name|पूर्ण नाव/, ['add_name']], [/spelling|incorrect|correct the|initials|चूक|स्पेलिंग/, ['where_name', 'spelling']], [/different|differs|same|as per|surname|वेगळे|आडनाव/, ['where_name', 'link']], [/./, ['where_name', 'spelling']]],
  person: [[/father|parent|guardian|वडिल|पालक/, ['whose']], [/./, ['whose', 'same_kind']]],
  signature: [[/stamp|seal|शिक्क/, ['who_signs', 'stamp']], [/./, ['who_signs']]],
  type: [[/other|different|दुसरे/, ['accepted']], [/./, ['why', 'accepted']]],
  attest: [[/./, ['attester']]],
  translate: [[/marathi|english|hindi|मराठी/, ['language', 'translator']], [/./, ['language', 'translator']]],
  format: [[/./, ['format']]],
  amount: [[/family|total|less|yearly|annual|calculation|वार्षिक/, ['figure', 'whose_income']], [/./, ['figure', 'which_fix']]],
  enquiry: [[/pending|awaited|completed|प्रलंबित|बाकी/, ['who_arranges', 'from_me']], [/./, ['who_arranges']]],
  visit: [[/contact|call|meet|present|संपर्क|उपस्थित/, ['counter', 'bring']], [/./, ['bring']]],
  photo: [[/./, ['photo']]],
  vague: [[/insufficient|not sufficient|inadequate|अपुर/, ['copy_or_other', 'period']], [/\{d\}|\{D\}|proper proof/, ['copy_or_other']], [/./, ['point']]],
}

export const MORE: [AskId[], string[]][] = [
  [['copy_or_other', 'period'], ['income proof is not enough', 'proof of income inadequate', 'income evidence not adequate', 'proof does not support income', 'income not established from proof', 'proof attached does not prove income', 'need more proof of income', 'पुरावा पुरेसा नाही', 'उत्पन्न सिद्ध होत नाही', 'उत्पन्नाचा पुरावा कमी आहे']],
  [['which_doc', 'period'], ['attach last three months salary slip', 'submit salary slip of last year', 'attach bank statement', 'upload latest pay slips', 'give 7/12 extract', 'submit income tax return for the year', 'form 16 required', 'salary slip required', 'पगारपत्रक आवश्यक', 'सातबारा उतारा जोडा', 'मागील वर्षाचे पगारपत्रक जोडा']],
  [['period', 'fresh'], ['salary slip only for one month', 'proof covers only six months', 'last financial year proof required', 'income of current year not shown', 'statement is of old period', 'full year income not shown', 'document older than one year', 'एकाच महिन्याचे पगारपत्रक आहे', 'पूर्ण वर्षाचे उत्पन्न दिसत नाही', 'मागील आर्थिक वर्षाचा पुरावा हवा']],
  [['date_seen'], ['date is not clear on document', 'date cannot be read', 'issue date not seen on proof', 'no date on document', 'date not readable', 'दिनांक स्पष्ट दिसत नाही', 'कागदपत्रावर दिनांक नाही']],
  [['where_name', 'spelling'], ['name on aadhaar and salary slip not matching', 'spelling differs in form and aadhaar', 'name in form not same as on document', 'father name spelling mistake', 'mother name wrong in form', 'नावाचे स्पेलिंग वेगळे आहे', 'वडिलांचे नाव चुकीचे आहे']],
  [['where_name', 'link'], ['surname changed after marriage', 'maiden name on document', 'old name on certificate', 'different name in ration card', 'लग्नानंतरचे नाव वेगळे आहे', 'कागदपत्रावर जुने नाव आहे']],
  [['whose', 'same_kind'], ['salary slip is of brother', 'proof is not of the earning member', 'document in name of uncle', 'income proof of father not attached', 'not in name of head of family', 'कुटुंबप्रमुखाच्या नावावर नाही']],
  [['who_signs', 'stamp'], ['employer sign and seal missing', 'sign and stamp of talathi required', 'signature and seal of officer not found', 'no stamp of office', 'तलाठ्याची सही व शिक्का नाही', 'मालकाची सही आणि शिक्का नाही']],
  [['who_signs'], ['applicant has not signed the declaration', 'parent signature required on declaration', 'thumb impression not accepted', 'sign on every page', 'अर्जदाराने सही केलेली नाही', 'पालकांची सही आवश्यक']],
  [['why', 'accepted'], ['employer letter not accepted', 'this proof cannot be accepted', 'handwritten letter not valid', 'xerox not accepted', 'screenshot not accepted', 'हस्तलिखित पत्र मान्य नाही', 'झेरॉक्स मान्य नाही']],
  [['figure', 'which_fix'], ['income in form does not match bank statement', 'form shows different income than salary slip', 'amount in words and figures differ', 'form 16 amount does not tally', 'पगारपत्रक आणि अर्जातील रक्कम वेगळी आहे']],
  [['figure', 'whose_income'], ['mother income not included', 'income of all family members not shown', 'only one person income given', 'total family income not correct', 'कुटुंबाचे एकूण उत्पन्न दाखवलेले नाही', 'आईचे उत्पन्न दाखवलेले नाही']],
  [['part', 'full'], ['back side of aadhaar not uploaded', 'only front side attached', 'second side missing', 'last lines not visible', 'stamp portion cut', 'मागील बाजू जोडलेली नाही', 'फक्त एक बाजू दिसते']],
  [['full', 'pages'], ['only first page uploaded', 'second page missing', 'all pages of passbook required', 'pages incomplete', 'फक्त पहिले पान जोडले आहे', 'सर्व पाने जोडा']],
  [['point'], ['returned', 'returned for correction', 'form has mistakes', 'see objection', 'not in order', 'kindly comply', 'correct errors', 'application not proper', 'शेरा पाहा', 'अर्जात चुका आहेत', 'पूर्तता करा', 'परत पाठवला']],
]
/** For the parts of the application where an unexplained remark has a better first question. */
export const BY_FIELD: Partial<Record<Field, AskId>> = { form_entry: 'entry', self_declaration: 'declaration' }
