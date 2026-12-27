import { CASES, setExamples } from '../engine/cases'
import type { Application, Form, L, Lang } from '../engine/types'

/** One row of the published service register: time limit, officer responsible and the two officers who hear appeals. */
export interface ServiceRow { id: string; name: L; days: number; officer: L; first: L; second: L }
export const REGISTER = { url: 'https://aaplesarkar.mahaonline.gov.in/en/CommonForm/ViewAllServices', checked: '27 Dec 2026' }

const NT: L = { en: 'Nayab Tahsildar', mr: 'नायब तहसीलदार' }, T: L = { en: 'Tahsildar', mr: 'तहसीलदार' }, SDO: L = { en: 'Sub-Divisional Officer', mr: 'उपविभागीय अधिकारी' }
const AC: L = { en: 'Additional Collector', mr: 'अपर जिल्हाधिकारी' }, C: L = { en: 'Collector', mr: 'जिल्हाधिकारी' }
const row = (id: string, en: string, mr: string, days: number, officer: L, first: L, second: L): ServiceRow => ({ id, name: { en, mr }, days, officer, first, second })

/** Revenue Department services as the portal's register lists them. Only the income certificate can be applied for here. */
export const SERVICES: ServiceRow[] = [
  row('income', 'Income certificate', 'उत्पन्न प्रमाणपत्र', 15, NT, T, SDO),
  row('domicile', 'Age, Nationality and Domicile Certificate', 'वय, राष्ट्रीयत्व आणि अधिवास प्रमाणपत्र', 15, T, SDO, AC),
  row('caste', 'Caste Certificate', 'जातीचे प्रमाणपत्र', 45, SDO, AC, C),
  row('ncl', 'Non Creamy Layer Certificate', 'नॉन क्रीमीलेअर प्रमाणपत्र', 21, SDO, AC, C),
  row('residence', 'Temporary Residence Certificate', 'तात्पुरत्या रहिवासाचे प्रमाणपत्र', 7, T, SDO, AC),
  row('senior', 'Senior Citizen Certificate', 'ज्येष्ठ नागरिक प्रमाणपत्र', 7, T, SDO, AC),
  row('landless', 'Proof of being a landless farm labourer', 'भूमिहीन शेतमजूर असल्याचा दाखला', 15, T, SDO, AC),
  row('rights', 'Certified copy of rights record', 'अधिकार अभिलेखाची प्रमाणित प्रत', 7, { en: 'Clerk or Talathi', mr: 'लिपिक किंवा तलाठी' }, NT, T),
]

/** One made-up family's applications: a remark that leaves the next step out, wrong advice, and a standard code. */
setExamples(() => {
  const { unclear, seeded, code } = CASES()
  return { unclear: { ...unclear, ref: 'IC-104' }, seeded, code: { ...code, ref: 'IC-106' } }
})

/** What was filled in on them. */
export const EXAMPLE_FORMS: Record<string, Form> = {
  unclear: { name: 'Meera Jadhav', place: 'Pune', income: '96,000', year: '2025-26', source: 'Contract work', docs: { identity_proof: 'Aadhaar card', address_proof: 'Ration card', income_proof: 'Salary slip', self_declaration: 'Signed' } },
  seeded: { name: 'Sunil Jadhav', place: 'Pune', income: '84,000', year: '2025-26', source: 'Daily wages', docs: { identity_proof: 'Voter ID card', address_proof: 'Electricity bill', income_proof: 'Employer’s letter', self_declaration: 'Signed' } },
  code: { name: 'Asha Jadhav', place: 'Pune', income: '60,000', year: '2025-26', source: 'Daily wages', docs: { identity_proof: 'Voter ID card', address_proof: 'Ration card', income_proof: 'Bank passbook pages', self_declaration: 'Signed' } },
}
export const formOf = (c: Application): Form | undefined => c.form ?? EXAMPLE_FORMS[c.id]
/** Fills the form in one press, so nobody has to type a real person's details. */
export const MADE_UP: Record<Lang, Form> = {
  en: { name: 'Asha More', place: 'Satara', income: '88,000', year: '2025-26', source: 'Salary', docs: { identity_proof: 'Aadhaar card', address_proof: 'Ration card', income_proof: 'Salary slip', self_declaration: 'Signed' } },
  mr: { name: 'आशा मोरे', place: 'सातारा', income: '88,000', year: '2025-26', source: 'पगार', docs: { identity_proof: 'आधार कार्ड', address_proof: 'शिधापत्रिका', income_proof: 'पगार पावती', self_declaration: 'सही केलेले' } },
}

/** Other words people search with, in both languages and in Marathi typed with English letters. */
export const ALSO: Record<string, string> = {
  income: 'salary utpann utpanna dakhla scholarship ebc पगार शिष्यवृत्ती मिळकत',
  domicile: 'adhivas nationality birth वय रहिवासी',
  caste: 'jati jaat jat sc st obc reservation आरक्षण',
  ncl: 'obc creamy jati आरक्षण',
  residence: 'address rahivasi rahiwasi पत्ता रहिवासी',
  senior: 'old age pension jyeshtha म्हातारे वृद्ध',
  landless: 'farmer worker shetmajur शेतकरी मजूर',
  rights: '7/12 8a satbara land farmer shet jamin सातबारा जमीन शेतकरी',
}
