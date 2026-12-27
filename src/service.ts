import type { Field, L } from './engine/types'

/**
 * Published facts about the service. Each one comes from the sources below. Nothing here is advice from Sudhaar.
 */
export const SOURCES: { name: L; url: string; checked: string }[] = [
  { name: { en: 'Revenue Department: fees, procedure and document checklist for the income certificate (PDF)', mr: 'महसूल विभाग: उत्पन्न प्रमाणपत्रासाठी शुल्क, प्रक्रिया आणि कागदपत्रांची यादी (PDF)' }, url: 'https://aaplesarkar.mahaonline.gov.in/pdf/Fees%2C%20Procedure%2C%20Checklist_Income%20Certificate.pdf', checked: '26 Dec 2026' },
  { name: { en: 'Maharashtra Right to Public Services Act, 2015, sections 5, 9 and 18 (PDF)', mr: 'महाराष्ट्र लोकसेवा हक्क अधिनियम, 2015, कलम 5, 9 आणि 18 (PDF)' }, url: 'https://prsindia.org/files/bills_acts/acts_states/maharashtra/2015/2015MH31.pdf', checked: '26 Dec 2026' },
  { name: { en: 'Chandrapur district administration: Setu branch', mr: 'चंद्रपूर जिल्हा प्रशासन: सेतू शाखा' }, url: 'https://chanda.nic.in/en/setu-branch/', checked: '26 Dec 2026' },
]

export const CHECKLIST: Partial<Record<Field, { rule: L; items: L[] }>> = {
  identity_proof: {
    rule: { en: 'Any one of these', mr: 'यापैकी कोणतेही एक' },
    items: [
      { en: 'PAN card', mr: 'पॅन कार्ड' }, { en: 'Passport', mr: 'पासपोर्ट' }, { en: 'RSBY card', mr: 'RSBY कार्ड' }, { en: 'Aadhaar card', mr: 'आधार कार्ड' },
      { en: 'Voter ID card', mr: 'मतदार ओळखपत्र' }, { en: 'Driving licence', mr: 'वाहन चालवण्याचा परवाना' }, { en: 'MNREGA job card', mr: 'मनरेगा जॉब कार्ड' },
      { en: 'Photo of the applicant', mr: 'अर्जदाराचा फोटो' }, { en: 'Identity card from a government or semi-government body', mr: 'शासकीय किंवा निमशासकीय संस्थेचे ओळखपत्र' },
    ],
  },
  address_proof: {
    rule: { en: 'Any one of these', mr: 'यापैकी कोणतेही एक' },
    items: [
      { en: 'Passport', mr: 'पासपोर्ट' }, { en: 'Water bill', mr: 'पाणीपट्टी बिल' }, { en: 'Ration card', mr: 'शिधापत्रिका' }, { en: 'Aadhaar card', mr: 'आधार कार्ड' },
      { en: 'Voter ID card', mr: 'मतदार ओळखपत्र' }, { en: 'Telephone bill', mr: 'टेलिफोन बिल' }, { en: 'Driving licence', mr: 'वाहन चालवण्याचा परवाना' },
      { en: 'Electricity bill', mr: 'वीज बिल' }, { en: 'Property tax receipt', mr: 'मालमत्ता कर पावती' }, { en: '7/12 and 8A extracts, or rent receipt', mr: '7/12 आणि 8अ उतारा किंवा भाडे पावती' },
    ],
  },
  age_proof: {
    rule: { en: 'Only for a minor. Any one of these', mr: 'फक्त अल्पवयीन अर्जदारासाठी. यापैकी कोणतेही एक' },
    items: [
      { en: 'SFC certificate', mr: 'SFC प्रमाणपत्र' }, { en: 'Birth certificate', mr: 'जन्म दाखला' }, { en: 'Bonafide certificate', mr: 'बोनाफाईड प्रमाणपत्र' },
      { en: 'School leaving certificate', mr: 'शाळा सोडल्याचा दाखला' }, { en: 'Extract from the primary school entry', mr: 'प्राथमिक शाळेतील नोंदीचा उतारा' },
    ],
  },
}
/** The gap this product exists for: the department's own list is silent on income proofs. */
export const INCOME_NOTE: L = {
  en: 'The department’s checklist does not name any income proof. It only asks for a self-declaration and “any other document apart from the above listed”. So when a remark about income proof is vague, only the officer can say what is needed.',
  mr: 'विभागाच्या यादीत उत्पन्नाच्या पुराव्याचे नाव दिलेले नाही. त्यात फक्त स्वघोषणापत्र आणि “वर दिलेल्यांव्यतिरिक्त इतर कोणतेही कागदपत्र” असे म्हटले आहे. म्हणून उत्पन्नाच्या पुराव्याबद्दलचा शेरा अस्पष्ट असेल तर नेमके काय हवे ते फक्त अधिकारीच सांगू शकतात.',
}
export const PORTAL = 'https://aaplesarkar.mahaonline.gov.in'
export const HELPLINE = '1800 120 8040'
