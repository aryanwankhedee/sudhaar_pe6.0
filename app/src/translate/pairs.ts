import type { L } from '../engine/types'
import { questionFor } from '../engine/assist'
import { CASES, FIELDS } from '../engine/cases'
import { RULES } from '../engine/rules'
import { NEEDS, ROWS } from '../data/rows'
import { PROBLEMS } from '../reader/problems'
import { CHECKLIST } from '../service'

const l = (en: string, mr: string): L => ({ en, mr })

/** Remarks officers often write, with a translation written by hand. The misspelt ones are copied as published (see data/remarks.ts). */
export const REMARKS: L[] = [
  l('Name does not match.', 'नाव जुळत नाही.'), l('Photo is not clear.', 'फोटो स्पष्ट नाही.'), l('Signature is missing.', 'सही नाही.'), l('The document is invalid.', 'कागदपत्र अवैध आहे.'), l('It cannot be seen clearly.', 'स्पष्ट दिसत नाही.'), l('The photo is old.', 'फोटो जुना आहे.'),
  l('The date is not valid.', 'दिनांक वैध नाही.'), l('The document cannot be seen.', 'कागदपत्र दिसत नाही.'), l('The certificate is not valid.', 'प्रमाणपत्र वैध नाही.'), l('The certificate is not uploaded.', 'प्रमाणपत्र अपलोड केलेले नाही.'), l('Resubmit the application.', 'पुन्हा सादर करा.'),
  l('Visit the office.', 'कार्यालयात या.'), l('Visit office', 'कार्यालयात या.'), l('Come to office', 'कार्यालयात या.'), l('Contact office', 'कार्यालयात संपर्क साधा.'), l('Contact the tehsil office.', 'तहसील कार्यालयात संपर्क साधा.'), l('Contact tehsil office', 'तहसील कार्यालयात संपर्क साधा.'), l('Visit the tehsil office.', 'तहसील कार्यालयात या.'), l('Do the needful', 'आवश्यक ती कार्यवाही करा.'), l('Make the correction.', 'दुरुस्ती करा.'), l('Validity expired', 'मुदत संपली आहे.'), l('Validity has expired.', 'मुदत संपली आहे.'), l('Rejected', 'नामंजूर.'), l('Not approved', 'मंजूर नाही.'),
  l('Income proof insufficient.', 'उत्पन्नाचा पुरावा अपुरा आहे.'), l('not clear view.', 'स्पष्ट दिसत नाही.'), l('date not valid', 'दिनांक वैध नाही.'), l('date not valid', 'तारीख वैध नाही.'),
  l('Bottom edge cut off. Send the full page.', 'खालची कडा कापली आहे. पूर्ण पान पाठवा.'), l('invalid document', 'कागदपत्र अवैध आहे.'), l('invalid documents', 'कागदपत्रे अवैध आहेत.'),
  l('Talathi report is missing.', 'तलाठी अहवाल नाही.'), l('Talathi report pending', 'तलाठी अहवाल प्रलंबित आहे.'), l('name not matching.', 'नाव जुळत नाही.'), l('name not match', 'नाव जुळत नाही.'), l('Document is not clear.', 'कागदपत्र अस्पष्ट आहे.'),
  l('document not visible', 'कागदपत्र दिसत नाही.'), l('Address proof is not proper.', 'पत्त्याचा पुरावा योग्य नाही.'), l('certificate not valid.', 'प्रमाणपत्र वैध नाही.'), l('Date of birth does not match.', 'जन्मतारीख जुळत नाही.'),
  l('Sign not present', 'सही नाही.'), l('Self-declaration is incomplete.', 'स्वघोषणापत्र अपूर्ण आहे.'), l('Income does not match.', 'उत्पन्न जुळत नाही.'), l('Name is different.', 'नावात फरक आहे.'), l('Amount does not match.', 'रक्कम जुळत नाही.'),
  l('C01: Unreadable scan', 'C01: स्कॅन वाचता येत नाही'), l('C02: Blank page uploaded', 'C02: कोरे पान अपलोड केले आहे'), l('C07: Attachment needs correction', 'C07: जोडलेल्या कागदपत्रात दुरुस्ती हवी'),
  l('certificate not uploded', 'प्रमाणपत्र अपलोड केलेले नाही.'), l('document not submitted', 'कागदपत्र सादर केलेले नाही.'), l('document not uploaded', 'कागदपत्र अपलोड केलेले नाही.'), l('date not vailed', 'दिनांक वैध नाही.'), l('invalid date', 'दिनांक अवैध आहे.'),
  l('date not clear', 'दिनांक स्पष्ट नाही.'), l('date not visible.', 'दिनांक दिसत नाही.'), l('invalid certificate.', 'प्रमाणपत्र अवैध आहे.'), l('not valid documents', 'कागदपत्रे वैध नाहीत.'), l('certificate not visible.', 'प्रमाणपत्र दिसत नाही.'),
  l('IMAGE NOT CLEAR', 'फोटो स्पष्ट नाही.'), l('image not loding', 'फोटो उघडत नाही.'), l('marksheet not clear', 'गुणपत्रिका स्पष्ट नाही.'), l('full certificate upload.', 'पूर्ण प्रमाणपत्र अपलोड करा.'), l('receipt not accepted.', 'पावती मान्य नाही.'), l('old receipt', 'पावती जुनी आहे.'),
  l('upload orginal marksheet', 'मूळ गुणपत्रिका अपलोड करा.'), l('online mark sheet not accepted', 'ऑनलाइन गुणपत्रिका मान्य नाही.'), l('not signed by talathi.', 'तलाठ्यांची सही नाही.'), l('not signed by Tahsildar/ Naib Tahsildar', 'तहसीलदार किंवा नायब तहसीलदार यांची सही नाही.'),
  l('7/12 not cleared', '7/12 उतारा स्पष्ट नाही.'), l('name not mentioned', 'नाव नमूद नाही.'), l('CANDIDATE NAME NOT MATCHING', 'अर्जदाराचे नाव जुळत नाही.'), l('surname not matching', 'आडनाव जुळत नाही.'), l('photo not uploaded.', 'फोटो अपलोड केलेला नाही.'),
  l('student name not mentioned.', 'विद्यार्थ्याचे नाव नमूद नाही.'), l('domicile not uploaded', 'अधिवास प्रमाणपत्र अपलोड केलेले नाही.'), l('not in the name of student', 'विद्यार्थ्याच्या नावावर नाही.'), l('upload tranlated certificate', 'भाषांतरित प्रमाणपत्र अपलोड करा.'), l('not translated', 'भाषांतर केलेले नाही.'),
  l('lc/ tc not uploded', 'शाळा सोडल्याचा दाखला अपलोड केलेला नाही.'), l('upload leaving certificate.', 'शाळा सोडल्याचा दाखला अपलोड करा.'), l('tc/lc not uploded', 'शाळा सोडल्याचा दाखला अपलोड केलेला नाही.'), l('sign not uploaded', 'सही अपलोड केलेली नाही.'), l('not signed', 'सही केलेली नाही.'),
  l('not attested', 'साक्षांकित नाही.'), l('7/12 not in prescribed format', '7/12 उतारा विहित नमुन्यात नाही.'), l('Photo not proper', 'फोटो योग्य नाही.'), l('Income Certificate not signed by the Deponent/Parent', 'उत्पन्न प्रमाणपत्रावर शपथ घेणाऱ्याची किंवा पालकांची सही नाही.'),
  l('Income Certificate not certified by HoD/DDO', 'उत्पन्न प्रमाणपत्र विभागप्रमुख किंवा आहरण अधिकाऱ्यांनी प्रमाणित केलेले नाही.'), l('Outdated Income Certificate', 'उत्पन्न प्रमाणपत्र जुने आहे.'), l('Income certificate not of 2023', 'उत्पन्न प्रमाणपत्र 2023 चे नाही.'), l('Income Certificate not of the Parent/ Guardian', 'उत्पन्न प्रमाणपत्र पालकांचे नाही.'),
  l('Page is cut off.', 'पान कापले आहे.'), l('Page is blurred.', 'पान अस्पष्ट आहे.'), l('Not proper', 'योग्य नाही.'), l('Resubmit', 'पुन्हा सादर करा.'), l('Give proper proof', 'योग्य पुरावा द्या.'), l('Application is incomplete.', 'अर्ज अपूर्ण आहे.'), l('There is an error.', 'त्रुटी आहे.'),
  l('Come to the office.', 'कार्यालयात या.'), l('Contact the office.', 'कार्यालयात संपर्क साधा.'), l('Bring the original documents.', 'मूळ कागदपत्रे घेऊन या.'),
]
const MORE: L[] = [
  l('What should I correct?', 'मी काय दुरुस्त करू?'), l('You do not need to do anything.', 'तुम्हाला काहीही करायचे नाही.'), l('As on the Aadhaar card', 'आधार कार्डाप्रमाणे'), l('Scholarship', 'शिष्यवृत्ती'), l('Admission', 'प्रवेश'), l('College', 'महाविद्यालय'),
]

/** Every pair of texts that Sudhaar itself writes or lists. A new line only has to be added where it is written. */
export const pairs = (): L[] => [
  ...REMARKS, ...MORE,
  ...Object.values(PROBLEMS).flatMap(p => [p.question, ...p.steps.flatMap(x => x.ask ? [x.found, x.ask] : [x.found])]),
  ...(['income_proof', 'form_entry', 'self_declaration'] as const).map(questionFor),
  ...Object.values(FIELDS), ...RULES.map(r => r.instruction), ...NEEDS,
  ...ROWS.flatMap(r => [...(r.docs ?? []), ...(r.answers ?? []).flatMap(a => a[1] ?? [])]),
  ...Object.values(CHECKLIST).flatMap(c => c?.items ?? []),
  ...Object.values(CASES()).flatMap(c => [c.remark, c.scriptedReply].flatMap(x => x?.reading.mr ? { en: x.text, mr: x.reading.mr } : [])),
]
