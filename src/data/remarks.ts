import type { Field } from '../engine/types'

/**
 * Remark wordings that officers have really used, copied from lists that were published online.
 * They come from college admissions and scholarships. No public list of returned income certificate
 * applications was found. Only the wording is kept: no name, number or other detail of any applicant.
 */
export const REMARK_SOURCES = {
  cet: { name: 'Maharashtra State CET Cell, provisional on-hold list, agriculture 2022-23', url: 'https://static.collegedekho.com/media/uploads/2022/10/05/provisional-on-hold-list.pdf' },
  mcaer: { name: 'MCAER, provisional rejection list, agriculture 2014-15', url: 'https://agriadmission13.wordpress.com/wp-content/uploads/2014/07/provisional-rejection-list2.pdf' },
  nagaland: { name: 'Nagaland Higher Education, PMSST rejected list 2023-24', url: 'https://highereducation.nagaland.gov.in/wp-content/uploads/2017/07/PMSST-REJECTED-LIST-2023-24.pdf' },
} as const
export type RemarkSource = keyof typeof REMARK_SOURCES

/** Original spelling. The field is the closest part of an income certificate application, chosen by us. */
const list = (source: RemarkSource, field: Field, ...texts: string[]) => texts.map(text => ({ text, source, field }))
export const REAL_REMARKS: { text: string; source: RemarkSource; field: Field }[] = [
  ...list('cet', 'income_proof',
    'certificate not uploded', 'document not submitted', 'document not uploaded', 'date not valid', 'date not vailed', 'invalid date', 'date not clear', 'date not visible.',
    'certificate not valid.', 'invalid certificate.', 'invalid document', 'invalid documents', 'not valid documents', 'not clear view.', 'certificate not visible.', 'IMAGE NOT CLEAR', 'image not loding',
    'marksheet not clear', 'full certificate upload.', 'receipt not accepted.', 'old receipt', 'upload orginal marksheet', 'online mark sheet not accepted', 'not signed by talathi.', 'not signed by Tahsildar/ Naib Tahsildar', '7/12 not cleared', 'name not mentioned'),
  ...list('cet', 'identity_proof', 'name not matching.', 'CANDIDATE NAME NOT MATCHING', 'name not match', 'surname not matching', 'photo not uploaded.', 'student name not mentioned.'),
  ...list('cet', 'address_proof', 'domicile not uploaded', 'not in the name of student', 'upload tranlated certificate', 'not translated'),
  ...list('cet', 'age_proof', 'lc/ tc not uploded', 'upload leaving certificate.', 'tc/lc not uploded'),
  ...list('cet', 'self_declaration', 'sign not uploaded', 'not signed'),
  ...list('mcaer', 'income_proof', 'Document not submitted', 'not attested', '7/12 not in prescribed format'),
  ...list('mcaer', 'self_declaration', 'Sign not present'),
  ...list('mcaer', 'identity_proof', 'Photo not proper'),
  ...list('nagaland', 'income_proof', 'Income Certificate not signed by the Deponent/Parent', 'Income Certificate not certified by HoD/DDO', 'Outdated Income Certificate', 'Income certificate not of 2023', 'Income Certificate not of the Parent/ Guardian'),
]

/** Offered while an applicant types, so nobody has to type a common remark in full. */
export const COMMON: Record<Field, string[]> = {
  income_proof: ['Income proof insufficient.', 'not clear view.', 'date not valid', 'Bottom edge cut off. Send the full page.', 'invalid document', 'उत्पन्नाचा पुरावा अपुरा आहे.', 'तलाठी अहवाल नाही.'],
  identity_proof: ['name not matching.', 'not clear view.', 'invalid document', 'कागदपत्र अस्पष्ट आहे.', 'नाव जुळत नाही.'],
  address_proof: ['document not visible', 'name not matching.', 'invalid document', 'पत्त्याचा पुरावा योग्य नाही.'],
  age_proof: ['document not visible', 'name not matching.', 'certificate not valid.', 'जन्मतारीख जुळत नाही.'],
  self_declaration: ['Sign not present', 'invalid document', 'सही नाही.', 'स्वघोषणापत्र अपूर्ण आहे.'],
  form_entry: ['name not matching.', 'Income does not match.', 'नावात फरक आहे.', 'रक्कम जुळत नाही.'],
}
