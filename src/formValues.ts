import type { L, Lang } from './engine/types'
import { CHECKLIST } from './service'

/** The choices on the income certificate form. */
export const SOURCES_OF_INCOME: L[] = [{ en: 'Salary', mr: 'पगार' }, { en: 'Farming', mr: 'शेती' }, { en: 'Daily wages', mr: 'रोजंदारी' }, { en: 'Contract work', mr: 'कंत्राटी काम' }, { en: 'Business', mr: 'व्यवसाय' }]
export const INCOME_PAPERS: L[] = [{ en: 'Salary slip', mr: 'पगार पावती' }, { en: 'Form 16', mr: 'फॉर्म 16' }, { en: '7/12 extract', mr: '7/12 उतारा' }, { en: 'Bank passbook pages', mr: 'बँक पासबुकची पाने' }, { en: 'Employer’s letter', mr: 'नोकरी देणाऱ्यांचे पत्र' }]
export const SIGNED: L = { en: 'Signed', mr: 'सही केलेले' }

const CHOICES = [...SOURCES_OF_INCOME, ...INCOME_PAPERS, SIGNED, ...Object.values(CHECKLIST).flatMap(x => x.items)]
/** Something picked from a list can be shown in either language. Anything typed stays as typed. */
export const inLang = (value: string, lang: Lang) => CHOICES.find(x => x.en === value || x.mr === value)?.[lang] ?? value
