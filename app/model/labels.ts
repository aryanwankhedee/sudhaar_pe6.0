import type { ProblemId } from '../src/reader/problems.ts'

/** What each published remark is about, decided by reading it. Set before the reader was trained, and used only to score it. */
const groups: Partial<Record<ProblemId, string[]>> = {
  missing: ['certificate not uploded', 'document not submitted', 'document not uploaded', 'domicile not uploaded', 'lc/ tc not uploded', 'upload leaving certificate.', 'tc/lc not uploded', 'Document not submitted', 'upload orginal marksheet'],
  date: ['date not valid', 'date not vailed', 'invalid date', 'date not clear', 'date not visible.', 'old receipt', 'Outdated Income Certificate', 'Income certificate not of 2023'],
  type: ['certificate not valid.', 'invalid certificate.', 'invalid document', 'invalid documents', 'not valid documents', 'receipt not accepted.', 'online mark sheet not accepted'],
  unreadable: ['not clear view.', 'certificate not visible.', 'IMAGE NOT CLEAR', 'image not loding', 'marksheet not clear', '7/12 not cleared'],
  cut_off: ['full certificate upload.'],
  signature: ['not signed by talathi.', 'not signed by Tahsildar/ Naib Tahsildar', 'sign not uploaded', 'not signed', 'Sign not present', 'Income Certificate not signed by the Deponent/Parent'],
  name: ['name not mentioned', 'name not matching.', 'CANDIDATE NAME NOT MATCHING', 'name not match', 'surname not matching', 'student name not mentioned.'],
  person: ['not in the name of student', 'Income Certificate not of the Parent/ Guardian'],
  translate: ['upload tranlated certificate', 'not translated'],
  attest: ['not attested', 'Income Certificate not certified by HoD/DDO'],
  format: ['7/12 not in prescribed format'],
  photo: ['photo not uploaded.', 'Photo not proper'],
}
export const LABELS: Record<string, ProblemId> = Object.fromEntries(Object.entries(groups).flatMap(([k, xs]) => xs.map(x => [x, k as ProblemId])))
