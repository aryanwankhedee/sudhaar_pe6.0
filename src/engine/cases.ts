import type { Application, CaseId, Desk, Field, L, OfficerText } from './types'
import { TODAY } from './rules'

const DESKS: L[] = [
  { en: 'Tehsil clerk', mr: 'तहसील लिपिक' },
  { en: 'Awwal Karkun', mr: 'अव्वल कारकून' },
  { en: 'Nayab Tahsildar', mr: 'नायब तहसीलदार' },
]
/** The three desks named in the Revenue Department's published workflow for this service. */
export const desk = (d: Desk): L => DESKS[d]
export const ALL_DESKS = DESKS
/** The desk a case is with, or the office as a whole when nobody knows which desk. */
export const deskName = (c: Pick<Application, 'desk' | 'deskKnown'>): L => c.deskKnown ? DESKS[c.desk] : { en: 'tehsil office', mr: 'तहसील कार्यालय' }
/** The exact correction picked by the office for the latest message, if there is one. */
export const directOf = (c: Application) => c.reply ? c.reply.direct : c.direct
export const isTest = (id: CaseId) => id.startsWith('test-')
export const isExample = (id: CaseId) => !id.startsWith('own-') && !isTest(id)

export const FIELDS: Record<Field, L> = {
  income_proof: { en: 'Income proof', mr: 'उत्पन्नाचा पुरावा' },
  identity_proof: { en: 'Proof of identity', mr: 'ओळखीचा पुरावा' },
  address_proof: { en: 'Proof of address', mr: 'पत्त्याचा पुरावा' },
  age_proof: { en: 'Age proof', mr: 'वयाचा पुरावा' },
  self_declaration: { en: 'Self-declaration', mr: 'स्वघोषणापत्र' },
  form_entry: { en: 'Details in the form', mr: 'अर्जातील माहिती' },
}
/** Every part except the form itself is corrected by attaching a file. */
export const isDocument = (f: Field) => f !== 'form_entry'

export const addDays = (iso: string, n: number) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000)
export const NOTIFIED_DAYS = 15

/** Reads a remark as typed. A code at the start, such as C01, is what links it to a fixed rule. */
export const asOfficerText = (text: string, mr = ''): OfficerText => {
  const code = /^\s*(C\d{2})\b/i.exec(text)?.[1].toUpperCase()
  return { text: text.trim(), reading: { en: '', mr }, ...(code && { code }) }
}

export interface NewCase {
  ref: string; remark: string; field: Field; desk?: Desk
  applied?: string; returned?: string; needBy?: string; needFor?: string; attached?: string; found?: number[]
}
export const newCase = (id: CaseId, n: NewCase, via: Application['via'], at: string): Application => ({
  id, via, ref: n.ref.trim(), remark: asOfficerText(n.remark),
  service: 'income_certificate', field: n.field, proofType: FIELDS[n.field], desk: n.desk ?? 0, deskKnown: n.desk !== undefined,
  applied: n.applied, returned: n.returned, needBy: n.needBy, needFor: n.needFor, attached: n.attached, ...(n.found?.length && { found: n.found }),
  stage: 'returned', returns: 1, viewed: false, draft: {}, earlier: [], usualRoute: false,
  timeline: [{ at, by: 'officer', text: { en: 'Returned for correction', mr: 'दुरुस्तीसाठी परत आला' } }],
})

/** Example applications. Fictional: no name, number, amount or document here belongs to a real person. */
const UNCLEAR: OfficerText = { text: 'Income proof insufficient.', reading: { en: '', mr: 'उत्पन्नाचा पुरावा अपुरा आहे.' } }
const REPLY: OfficerText = {
  text: 'The bottom of the page is cut off. Upload a full copy of the same page.',
  reading: { en: '', mr: 'पानाचा खालचा भाग कापला गेला आहे. त्याच पानाची पूर्ण प्रत अपलोड करा.' },
}
const make = (id: CaseId, ref: string, remark: OfficerText, d: Desk, via: Application['via'] = 'online', scriptedReply = REPLY): Application => ({
  ...newCase(id, { ref, remark: remark.text, field: 'income_proof', desk: d, applied: addDays(TODAY, -11), returned: addDays(TODAY, -2) }, via, short(addDays(TODAY, -2))),
  remark, scriptedReply,
})
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const short = (iso: string) => `${Number(iso.slice(8))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`

/** Loaded when the service opens, so every screen has something to show. The rest are used by the tests. */
const FIRST_EXAMPLES = (): Record<CaseId, Application> => {
  const { unclear, seeded } = CASES(), asked = addDays(TODAY, -1)
  const waiting: Application = {
    ...newCase('waiting', { ref: 'IC-118', remark: 'नाव जुळत नाही.', field: 'identity_proof', desk: 1, applied: addDays(TODAY, -9), returned: addDays(TODAY, -3), needBy: addDays(TODAY, 6), needFor: 'महाविद्यालय प्रवेश', attached: 'आधार कार्ड', found: [0] }, 'kendra', short(addDays(TODAY, -3))),
    stage: 'sent', viewed: true,
  }
  waiting.sent = { text: 'अर्जातील आणि कागदपत्रातील नावाचे स्पेलिंग वेगळे आहे. दोन्हींपैकी कोणते स्पेलिंग वापरू?', at: short(asked), edited: false }
  waiting.timeline.push({ at: short(asked), by: 'applicant', text: { en: 'Question sent to the reviewing officer', mr: 'अर्ज तपासणाऱ्या अधिकाऱ्याला प्रश्न पाठवला' } })
  return { unclear, waiting, seeded }
}

let examples = FIRST_EXAMPLES
export const EXAMPLES = () => examples()
/** The whole portal opens with its own three. */
export const setExamples = (make: () => Record<CaseId, Application>) => { examples = make }

export const CASES = (): Record<CaseId, Application> => ({
  unclear: { ...make('unclear', 'IC-103', UNCLEAR, 2), needBy: addDays(TODAY, 9), needFor: 'MahaDBT scholarship' },
  code: make('code', 'IC-101', { code: 'C01', text: 'C01: Unreadable scan', reading: { en: '', mr: 'स्कॅन वाचता येत नाही.' } }, 0),
  clear: make('clear', 'IC-102', { text: 'Bottom edge cut off. Send the full page.', reading: { en: '', mr: 'खालची कडा कापली आहे. पूर्ण पान पाठवा.' } }, 0),
  expired: make('expired', 'IC-104', { code: 'C07', text: 'C07: Attachment needs correction', reading: { en: '', mr: 'जोडलेल्या कागदपत्रात दुरुस्ती हवी आहे.' } }, 1, 'online',
    { text: 'The scan is blurred. Upload a readable copy.', reading: { en: '', mr: 'स्कॅन अस्पष्ट आहे. वाचता येईल अशी प्रत अपलोड करा.' } }),
  seeded: make('seeded', 'IC-105', UNCLEAR, 1),
  assist: make('assist', 'IC-206', UNCLEAR, 2, 'kendra'),
  assistSeeded: make('assistSeeded', 'IC-207', UNCLEAR, 1, 'kendra'),
})

export const isSeeded = (id: CaseId) => id === 'seeded' || id === 'assistSeeded'
