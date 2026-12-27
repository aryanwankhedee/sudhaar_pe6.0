import type { Field, L } from '../engine/types'
import type { Pick } from '../engine/replies'

/**
 * The remarks and officers' answers the question model learns from, and that the made-up test applications are built on.
 * No name, number, amount or document belongs to anyone. The remarks under "Published wording" use words that officers
 * have really used (see remarks.ts). How often each one appears was chosen by us. It is not a measurement.
 */
export interface Row {
  remark: string; n: number; field: Field
  /** Answers in the order they are given out, repeated until everyone who asked has one. */
  answers?: [Pick, L?][]
  docs?: L[]
}
const l = (en: string, mr: string): L => ({ en, mr })
export const none = l('', '')
const SLIP = l('Salary slip', 'पगारपत्रक'), LAND = l('7/12 extract', '7/12 उतारा'), BANK = l('Bank passbook pages', 'बँक पासबुकची पाने'), EMPLOYER = l('Employer’s letter', 'मालकाचे पत्र'), F16 = l('Form 16', 'फॉर्म 16')
const RATION = l('Ration card', 'शिधापत्रिका'), LIGHT = l('Electricity bill', 'वीज बिल'), AADHAAR = l('Aadhaar card', 'आधार कार्ड'), PAN = l('PAN card', 'पॅन कार्ड'), LC = l('School leaving certificate', 'शाळा सोडल्याचा दाखला'), DECL = l('Self-declaration', 'स्वघोषणापत्र')
const YEAR = l('Salary slips for the full 2025-26 year', '2025-26 या पूर्ण वर्षाची पगारपत्रके'), LAND_NEW = l('7/12 extract from this year', 'या वर्षाचा 7/12 उतारा')
const BOTH_NAMES = l('A document that shows both spellings of the name', 'नावाची दोन्ही स्पेलिंग असलेले कागदपत्र'), NAME = l('Applicant’s name, spelled as on the Aadhaar card', 'अर्जदाराचे नाव, आधार कार्डावर आहे तसे')
const TALATHI = l('The office will get the report from the Talathi.', 'तलाठ्यांकडून अहवाल कार्यालय स्वतः मागवेल.'), INCOME = l('Annual income, as on the salary slips', 'वार्षिक उत्पन्न, पगारपत्रकाप्रमाणे')

export const ROWS: Row[] = [
  // Published wording
  { remark: 'not clear view.', n: 13, field: 'income_proof', answers: [['readable']], docs: [SLIP, LAND, BANK] },
  { remark: 'name not matching.', n: 13, field: 'identity_proof', answers: [['entry', NAME], ['document', BOTH_NAMES], ['document', AADHAAR], ['entry', NAME]], docs: [PAN, AADHAAR] },
  { remark: 'date not valid', n: 11, field: 'income_proof', answers: [['document', YEAR], ['document', LAND_NEW], ['document', YEAR]], docs: [SLIP, LAND] },
  { remark: 'Sign not present', n: 11, field: 'self_declaration', answers: [['signed']], docs: [DECL] },
  { remark: 'invalid document', n: 9, field: 'income_proof', answers: [['document', F16], ['document', YEAR], ['readable'], ['document', LAND_NEW]], docs: [EMPLOYER, BANK] },
  { remark: 'document not visible', n: 6, field: 'address_proof', docs: [RATION, LIGHT] },
  { remark: 'certificate not uploded', n: 4, field: 'age_proof', answers: [['document', LC]], docs: [none] },
  // Income certificate wording, written by us
  { remark: 'Income proof insufficient.', n: 13, field: 'income_proof', answers: [['document', YEAR], ['full'], ['document', F16], ['wait', TALATHI]], docs: [SLIP, EMPLOYER, BANK] },
  { remark: 'C01: Unreadable scan', n: 7, field: 'income_proof', docs: [SLIP, LAND] },
  { remark: 'Bottom edge cut off. Send the full page.', n: 5, field: 'income_proof', docs: [SLIP, BANK] },
  { remark: 'C02: Blank page uploaded', n: 3, field: 'address_proof', docs: [LIGHT] },
  { remark: 'C07: Attachment needs correction', n: 3, field: 'income_proof', docs: [EMPLOYER] },
  { remark: 'Talathi report pending', n: 5, field: 'income_proof', answers: [['wait', TALATHI]], docs: [LAND] },
  { remark: 'उत्पन्नाचा पुरावा अपुरा आहे.', n: 6, field: 'income_proof', answers: [['document', YEAR], ['document', LAND_NEW]], docs: [LAND, SLIP] },
  { remark: 'नाव जुळत नाही.', n: 4, field: 'form_entry', answers: [['entry', NAME]], docs: [none] },
  { remark: 'खालची कडा कापली आहे. पूर्ण पान पाठवा.', n: 4, field: 'address_proof', docs: [RATION] },
  { remark: 'रक्कम जुळत नाही.', n: 3, field: 'form_entry', answers: [['entry', INCOME]], docs: [none] },
]
export const NEEDS = [l('MahaDBT scholarship', 'महाडीबीटी शिष्यवृत्ती'), l('College admission', 'महाविद्यालय प्रवेश'), l('Hostel admission', 'वसतिगृह प्रवेश'), l('School fee concession', 'शाळेच्या फीमध्ये सवलत'), l('Government health scheme', 'शासकीय आरोग्य योजना')]
