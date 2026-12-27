import type { Field, L } from '../engine/types'
import type { ProblemId } from './problems.ts'

/**
 * The details an officer's answer may have to settle. The question model picks which of these a remark leaves open;
 * the sentences are written here, with places for the paper, year, person or part of the page the officer named.
 */
export const ASK_IDS = ['copy_or_other', 'part', 'full', 'pages', 'opened', 'which_doc', 'period', 'which_date', 'fresh', 'date_seen', 'where_name', 'spelling', 'link', 'add_name', 'whose', 'same_kind', 'who_signs', 'stamp', 'why', 'accepted', 'attester', 'language', 'translator', 'format', 'figure', 'which_fix', 'whose_income', 'who_arranges', 'from_me', 'bring', 'counter', 'photo', 'point', 'entry', 'declaration'] as const
export type AskId = typeof ASK_IDS[number]

/** A paper the officer may name. `ob` is the Marathi form that takes an ending. `dated` papers cover a period. */
export interface Paper { words: string[]; en: string; mr: string; ob: string; dated?: true; named?: true }
const paper = (en: string, mr: string, ob: string, words: string[], dated?: true): Paper => ({ words, en, mr, ob, named: true, ...(dated && { dated }) })
/** The name is only ever repeated back when the officer used it, never suggested. */
export const PAPERS: Paper[] = [
  paper('Form 16', 'फॉर्म 16', 'फॉर्म 16 ', ['form 16', 'form-16', 'form no. 16', 'form no 16', 'फॉर्म 16', 'फॉर्म १६'], true),
  paper('the salary slip', 'पगारपत्रक', 'पगारपत्रका', ['salary slip', 'salary slips', 'pay slip', 'pay slips', 'payslip', 'salary certificate', 'पगारपत्रक', 'वेतन', 'वेतनपत्रक'], true),
  paper('the income tax return', 'आयकर विवरणपत्र', 'आयकर विवरणपत्रा', ['income tax return', 'tax return', 'itr', 'आयकर', 'आयकर विवरणपत्र'], true),
  paper('the bank statement', 'बँक पासबुक', 'बँक पासबुका', ['bank statement', 'passbook', 'bank passbook', 'बँक पासबुक', 'पासबुक'], true),
  paper('the 7/12 extract', '7/12 उतारा', '7/12 उताऱ्या', ['7/12', '७/१२', '7-12'], true),
  paper('the land record extract', 'सातबारा उतारा', 'सातबारा उताऱ्या', ['8a', '8-a', 'सातबारा', 'land record', 'land extract'], true),
  paper('the ration card', 'शिधापत्रिका', 'शिधापत्रिके', ['ration card', 'रेशन कार्ड', 'शिधापत्रिका']),
  paper('the Aadhaar card', 'आधार कार्ड', 'आधार कार्डा', ['aadhaar', 'aadhar', 'adhar', 'aadhaar card', 'आधार']),
  paper('the PAN card', 'पॅन कार्ड', 'पॅन कार्डा', ['pan card', 'pan', 'पॅन']),
  paper('the electricity bill', 'वीज बिल', 'वीज बिला', ['electricity bill', 'light bill', 'वीज बिल'], true),
  paper('the rent receipt', 'भाडे पावती', 'भाडे पावती', ['rent receipt', 'rent agreement', 'भाडे'], true),
  paper('the school leaving certificate', 'शाळा सोडल्याचा दाखला', 'शाळा सोडल्याच्या दाखल्या', ['leaving certificate', 'शाळा सोडल्याचा']),
  paper('the LC', 'एलसी', 'एलसी', ['lc', 'tc', 'एलसी', 'टीसी']),
  paper('the birth certificate', 'जन्म दाखला', 'जन्म दाखल्या', ['birth certificate', 'जन्म', 'जन्म दाखला']),
  paper('the bonafide certificate', 'बोनाफाईड प्रमाणपत्र', 'बोनाफाईड प्रमाणपत्रा', ['bonafide', 'bona fide', 'बोनाफाईड']),
  paper('the domicile certificate', 'अधिवास प्रमाणपत्र', 'अधिवास प्रमाणपत्रा', ['domicile', 'अधिवास']),
  paper('the marksheet', 'गुणपत्रिका', 'गुणपत्रिके', ['marksheet', 'mark sheet', 'गुणपत्रिका']),
  paper('the affidavit', 'प्रतिज्ञापत्र', 'प्रतिज्ञापत्रा', ['affidavit', 'प्रतिज्ञापत्र', 'शपथपत्र']),
  paper('my self-declaration', 'स्वघोषणापत्र', 'स्वघोषणापत्रा', ['self declaration', 'self-declaration', 'declaration', 'स्वघोषणापत्र', 'स्वघोषणा']),
]
/** What the question calls the paper when the officer did not name one. */
const own = (en: string, mr: string, ob: string, dated?: true): Paper => ({ words: [], en, mr, ob, ...(dated && { dated }) })
export const SENT: Record<Field, Paper> = {
  income_proof: own('this income proof', 'उत्पन्नाचा पुरावा', 'उत्पन्नाच्या पुराव्या', true),
  identity_proof: own('my identity proof', 'ओळखीचा पुरावा', 'ओळखीच्या पुराव्या'),
  address_proof: own('my address proof', 'पत्त्याचा पुरावा', 'पत्त्याच्या पुराव्या'),
  age_proof: own('my age proof', 'वयाचा पुरावा', 'वयाच्या पुराव्या'),
  self_declaration: own('my self-declaration', 'स्वघोषणापत्र', 'स्वघोषणापत्रा'),
  form_entry: own('my document', 'माझे कागदपत्र', 'माझ्या कागदपत्रा'),
}

/** What the officer's own words already settle. */
export interface Details { p: Paper; named: Paper[]; field: Field; year?: string; months?: true; sign: boolean; who?: { en: string; mr: string; ob: string; signs?: true }; stamp: boolean; surname: boolean; originals: boolean; back: boolean; marathi: boolean; talathi: boolean }

const l = (en: string, mr: string): L => ({ en, mr })
/** Kept short and plain on purpose: one thing at a time, in words anyone would use at a counter. */
export const ASKS: Record<AskId, { label: L; say: (d: Details) => L }> = {
  copy_or_other: { label: l('Same paper or another', 'तेच कागदपत्र की वेगळे'), say: d => d.p.named || d.field !== 'income_proof'
    ? l(`Can I send a clearer copy of ${d.p.en}, or do you need a different document?`, `${d.p.ob}ची स्पष्ट प्रत चालेल का, की वेगळे कागदपत्र हवे?`)
    : l('Can I send a clearer copy of this proof, or do you need a different document? If so, which one?', 'याच कागदपत्राची स्पष्ट प्रत चालेल का? वेगळे कागदपत्र हवे असल्यास कोणते ते सांगा.') },
  part: { label: l('Which part of the page', 'पानाचा कोणता भाग'), say: d => l(`Which part of ${d.p.en} is not clear?`, `${d.p.ob}चा कोणता भाग स्पष्ट दिसत नाही?`) },
  full: { label: l('Whole page', 'पूर्ण पान'), say: d => d.back
    ? l(`Should I send both sides of ${d.p.en}?`, `${d.p.ob}च्या दोन्ही बाजू पाठवू का?`) : l(`Can I send the full page of ${d.p.en} again?`, `${d.p.ob}चे पूर्ण पान पुन्हा पाठवू का?`) },
  pages: { label: l('How many pages', 'किती पाने'), say: d => l(`Do you need every page of ${d.p.en}?`, `${d.p.ob}ची सर्व पाने हवी आहेत का?`) },
  opened: { label: l('Missing or did not open', 'जोडलेले नाही की उघडत नाही'), say: () => l('Was the file missing, or did it not open?', 'फाइल जोडलेली नव्हती की ती उघडली नाही?') },
  which_doc: { label: l('Exact document', 'नेमके कागदपत्र'), say: d => d.named.length > 1
    ? l(`Do you need both ${d.named[0].en} and ${d.named[1].en}?`, `${d.named[0].mr} आणि ${d.named[1].mr} दोन्ही हवे आहेत का?`)
    : d.p.named ? l(`Should I add ${d.p.en}, or send it in place of what I attached?`, `${d.p.mr} आणखी जोडू की आताच्या कागदपत्राऐवजी पाठवू?`)
    : l('Which document is missing?', 'कोणते कागदपत्र कमी आहे?') },
  period: { label: l('Year or months covered', 'कोणता कालावधी'), say: d => d.year
    ? l(`Do you need ${d.p.en} for all of ${d.year}?`, `${d.p.ob}त ${d.year} या पूर्ण वर्षाची माहिती हवी का?`)
    : d.months ? l(`Which months of ${d.p.en} do you need?`, `${d.p.ob}त कोणत्या महिन्यांची माहिती हवी?`) : l(`Which year should ${d.p.en} be for?`, `${d.p.ob}त कोणत्या वर्षाची माहिती हवी?`) },
  which_date: { label: l('Which date', 'कोणता दिनांक'), say: d => l(`Which date on ${d.p.en} is wrong, and what should it be?`, `${d.p.ob}वरील कोणता दिनांक चुकला आहे आणि कोणता हवा?`) },
  fresh: { label: l('Newly issued copy', 'नवीन काढलेली प्रत'), say: d => l(`Do I need to get a new copy of ${d.p.en}?`, `${d.p.ob}ची नवीन प्रत काढावी लागेल का?`) },
  date_seen: { label: l('Date missing or unclear', 'दिनांक नाही की दिसत नाही'), say: d => l(`Is there no date on ${d.p.en}, or is it only unclear?`, `${d.p.ob}वर दिनांक नाही की तो स्पष्ट दिसत नाही?`) },
  where_name: { label: l('Where the name differs', 'नाव कुठे वेगळे आहे'), say: d => {
    const what = d.surname ? l('surname', 'आडनाव') : l('name', 'नाव')
    return d.named.length > 1 ? l(`Should I use the ${what.en} on ${d.named[0].en} or on ${d.named[1].en}?`, `${d.named[0].ob}वरील ${what.mr} वापरू की ${d.named[1].ob}वरील?`)
      : d.p.named ? l(`Should I change the ${what.en} in my form to match ${d.p.en}?`, `अर्जातील ${what.mr} ${d.p.ob}प्रमाणे बदलू का?`)
      : l(`Where does the ${what.en} not match: in my form or on a document?`, `${what.mr} कुठे जुळत नाही: अर्जात की कागदपत्रावर?`)
  } },
  spelling: { label: l('Correct spelling', 'योग्य स्पेलिंग'), say: d => d.who && !d.who.signs
    ? l(`How should my ${d.who.en}’s name be spelt?`, `माझ्या ${d.who.ob}च्या नावाचे योग्य स्पेलिंग कोणते?`) : l('Which spelling should I use?', 'कोणते स्पेलिंग वापरू?') },
  link: { label: l('Proof of both names', 'दोन्ही नावांचा पुरावा'), say: () => l('Can I correct my form, or do you need proof of both names?', 'अर्जात दुरुस्ती करू की दोन्ही नावांचा पुरावा हवा?') },
  add_name: { label: l('Where the full name goes', 'पूर्ण नाव कुठे हवे'), say: d => l(`Should the full name be in my form or on ${d.p.en}?`, `पूर्ण नाव अर्जात हवे की ${d.p.ob}वर?`) },
  whose: { label: l('Whose name', 'कोणाच्या नावावर'), say: d => d.who && !d.who.signs
    ? l(`Must ${d.p.en} be in my ${d.who.en}’s name?`, `${d.p.mr} माझ्या ${d.who.ob}च्याच नावावर हवे का?`) : l(`Whose name should ${d.p.en} be in?`, `${d.p.mr} कोणाच्या नावावर हवे?`) },
  same_kind: { label: l('Same kind of paper', 'त्याच प्रकारचे कागदपत्र'), say: () => l('Will the same paper in the right name do?', 'योग्य नावावरचे तेच कागदपत्र चालेल का?') },
  who_signs: { label: l('Who has to sign', 'कोणाची सही'), say: d => d.who?.signs
    ? l(`Should I get the ${d.who.en}’s signature on ${d.p.en} myself?`, `${d.p.ob}वर ${d.who.ob}ची सही मी स्वतः घ्यायची का?`)
    : d.who ? l(`Does my ${d.who.en} have to sign ${d.p.en}?`, `${d.p.ob}वर माझ्या ${d.who.ob}ची सही हवी का?`)
    : d.p.named || d.field === 'self_declaration' ? l(`Who should sign ${d.p.en}?`, `${d.p.ob}वर कोणाची सही हवी?`) : l('Which paper needs a signature, and whose?', 'कोणत्या कागदावर आणि कोणाची सही हवी?') },
  stamp: { label: l('Stamp', 'शिक्का'), say: d => {
    const what = d.sign ? l('signature and stamp', 'सही आणि शिक्का') : l('stamp', 'शिक्का')
    return d.who?.signs ? l(`Should I get the ${d.who.en}’s ${what.en} on ${d.p.en} myself?`, `${d.p.ob}वर ${d.who.ob}चा ${what.mr} मी स्वतः घ्यायचा का?`) : l(`Whose ${what.en} should be on ${d.p.en}?`, `${d.p.ob}वर कोणाचा ${what.mr} हवा?`)
  } },
  why: { label: l('What is wrong with it', 'त्यात काय चूक आहे'), say: d => l(`What is wrong with ${d.p.en}, and what should I send instead?`, `${d.p.ob}त काय चूक आहे आणि त्याऐवजी काय पाठवू?`) },
  accepted: { label: l('What will be accepted', 'काय चालेल'), say: () => l('Which document should I send instead?', 'त्याऐवजी कोणते कागदपत्र पाठवू?') },
  attester: { label: l('Who attests', 'कोणी साक्षांकित करायचे'), say: d => l(`Can I attest ${d.p.en} myself, or who should do it?`, `${d.p.ob}ची प्रत मी स्वतः साक्षांकित करू का, की कोणाकडून करून घेऊ?`) },
  language: { label: l('Language', 'भाषा'), say: d => d.marathi
    ? l(`Should I send the Marathi translation along with ${d.p.en}?`, `मराठी भाषांतर ${d.p.ob}सोबत पाठवू का?`) : l(`Which language should ${d.p.en} be translated into?`, `${d.p.ob}चे भाषांतर कोणत्या भाषेत हवे?`) },
  translator: { label: l('Who translates', 'भाषांतर कोणी करायचे'), say: () => l('Can I translate it myself?', 'भाषांतर मी स्वतः करू का?') },
  format: { label: l('Accepted format', 'कोणता नमुना'), say: d => l(`Which format should ${d.p.en} be in, and where can I get it?`, `${d.p.ob}साठी कोणता नमुना हवा आणि तो कुठे मिळेल?`) },
  figure: { label: l('Which figure', 'कोणती रक्कम'), say: d => d.p.named
    ? l(`Should I change the income in my form to match ${d.p.en}?`, `अर्जातील उत्पन्न ${d.p.ob}प्रमाणे बदलू का?`) : l('Which amount in my form does not match, and what should it be?', 'अर्जातील कोणती रक्कम जुळत नाही आणि ती किती हवी?') },
  which_fix: { label: l('Form or proof', 'अर्ज की पुरावा'), say: () => l('Should I correct my form, or add more proof?', 'अर्जात दुरुस्ती करू की आणखी पुरावा जोडू?') },
  whose_income: { label: l('Whose income counts', 'कोणाचे उत्पन्न धरायचे'), say: () => l('Whose income should I add?', 'कोणाचे उत्पन्न लिहू?') },
  who_arranges: { label: l('Who arranges it', 'कोण मागवणार'), say: d => d.talathi
    ? l('Do I bring the Talathi’s report, or will your office get it?', 'तलाठ्यांचा अहवाल मी आणू की तुमचे कार्यालय मागवेल?') : l('Do I bring this report, or will your office get it?', 'हा अहवाल मी आणू की तुमचे कार्यालय मागवेल?') },
  from_me: { label: l('Anything needed from me', 'माझ्याकडून काय हवे'), say: () => l('Do you need anything from me for it?', 'त्यासाठी माझ्याकडून काही हवे आहे का?') },
  bring: { label: l('What to bring', 'काय आणायचे'), say: d => d.p.named
    ? l(`Can I send a photo of the original ${d.p.en.replace(/^(the|my|this) /, '')} instead of visiting?`, `कार्यालयात न येता ${d.p.ob}च्या मूळ प्रतीचा फोटो पाठवता येईल का?`) : l('Can I send this online instead of visiting? If not, what should I bring?', 'कार्यालयात न येता हे ऑनलाइन पाठवता येईल का? नाहीतर सोबत काय आणू?') },
  counter: { label: l('Whom to meet', 'कोणाला भेटायचे'), say: () => l('Whom should I meet at the office?', 'कार्यालयात कोणाला भेटू?') },
  photo: { label: l('What is wrong with the photo', 'फोटोत काय चूक आहे'), say: () => l('What is wrong with my photo?', 'माझ्या फोटोत काय चूक आहे?') },
  point: { label: l('What needs correction', 'नेमके काय दुरुस्त करायचे'), say: () => l('What exactly should I correct?', 'मी नेमके काय दुरुस्त करू?') },
  entry: { label: l('Which entry', 'कोणती नोंद'), say: () => l('Which entry in my form needs correction, and what should it say?', 'माझ्या अर्जातील कोणती नोंद दुरुस्त करायची आहे आणि तिथे काय लिहायचे ते सांगा.') },
  declaration: { label: l('What to change in it', 'त्यात काय बदलायचे'), say: () => l('What should I change in my self-declaration?', 'माझ्या स्वघोषणापत्रात काय बदलू?') },
}

/** Which details make sense for each kind of remark, the most useful one first. */
export const FITS: Record<ProblemId, AskId[]> = {
  unreadable: ['copy_or_other', 'part', 'opened', 'full', 'date_seen'], cut_off: ['full', 'part', 'pages'], missing: ['which_doc', 'opened', 'period', 'pages'],
  date: ['which_date', 'period', 'fresh', 'date_seen'], name: ['where_name', 'link', 'spelling', 'add_name'], person: ['whose', 'same_kind'], signature: ['who_signs', 'stamp'],
  type: ['why', 'accepted', 'period'], attest: ['attester'], translate: ['language', 'translator'], format: ['format', 'accepted'], amount: ['figure', 'which_fix', 'whose_income'],
  enquiry: ['who_arranges', 'from_me'], visit: ['counter', 'bring'], photo: ['photo'], vague: ['copy_or_other', 'which_doc', 'period', 'why', 'entry', 'declaration', 'point'],
}
