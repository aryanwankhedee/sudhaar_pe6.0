import type { Application, Desk, Field, L } from '../engine/types'
import { addDays, newCase, short } from '../engine/cases'
import { decide } from '../engine/pipeline'
import { reply, type Pick, type Reply } from '../engine/replies'
import { RULES, TODAY } from '../engine/rules'

/**
 * 120 made-up applications, the same every time. No name, number, amount or document belongs to anyone.
 * The remarks marked "published" use wording that officers have really used (see remarks.ts). How often each
 * one appears here was chosen by us so that every route through the service can be tried. It is not a measurement.
 */
interface Row {
  remark: string; n: number; field: Field
  /** Answers in the order they are given out, repeated until everyone who asked has one. */
  answers?: [Pick, L?][]
  docs?: L[]
}
const l = (en: string, mr: string): L => ({ en, mr })
const none = l('', '')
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

/** Small seeded generator, so the set never changes between visits. */
function random(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

export function testApplications(): Application[] {
  const next = random(516), upTo = (n: number) => Math.floor(next() * n)
  const rows = ROWS.flatMap(r => Array.from({ length: r.n }, (_, i) => ({ r, i })))
  for (let i = rows.length - 1; i > 0; i--) { const j = upTo(i + 1); [rows[i], rows[j]] = [rows[j], rows[i]] }
  return rows.map(({ r, i }, k): Application => {
    const marathi = /[\u0900-\u097F]/.test(r.remark), kendra = next() < 0.35, asks = !!r.answers
    // About a third of those who can ask are still waiting, half have an answer, the rest have not acted yet.
    const slot = (i * 7 + 3) % 10, answered = asks && slot < 6, sent = asks && slot >= 6 && slot < 9
    const age = 5 + upTo(answered ? 30 : 22), back = Math.max(1, age - 3 - upTo(5)), asked = Math.max(1, back - 1 - upTo(2)), replied = Math.max(0, asked - 1 - upTo(3))
    const day = (ago: number) => addDays(TODAY, -ago), need = NEEDS[upTo(NEEDS.length)]
    const c = newCase(`test-${k + 1}`, {
      ref: `T-${2001 + k}`, remark: r.remark, field: r.field, desk: Math.min(2, upTo(4)) as Desk, applied: day(age), returned: day(back),
      ...(next() < 0.5 && { needBy: addDays(TODAY, 2 + upTo(34)), needFor: marathi ? need.mr : need.en }),
    }, kendra ? 'kendra' : 'online', short(day(back)))
    const doc = r.docs?.[i % r.docs.length]
    if (doc?.en) c.attached = marathi ? doc.mr : doc.en
    if (sent || answered) {
      const o = decide({ officer: c.remark, service: c.service, field: c.field, rules: RULES, today: TODAY })
      const mr = marathi || next() < 0.4, text = o.kind === 'ask' ? o.draft : l('What should I correct?', 'मी काय दुरुस्त करू?')
      c.stage = 'sent'; c.viewed = true
      c.sent = { text: mr ? text.mr : text.en, at: short(day(asked)), edited: false }
      c.timeline.push({ at: short(day(asked)), by: 'applicant', text: l('Question sent to the reviewing officer', 'अर्ज तपासणाऱ्या अधिकाऱ्याला प्रश्न पाठवला') })
    }
    if (answered) {
      const [pick, detail] = r.answers![i % r.answers!.length], a: Reply = reply(pick, detail ?? none, marathi)
      c.stage = 'replied'; c.reply = { ...a, at: short(day(replied)) }
      c.timeline.push({ at: short(day(replied)), by: 'officer', text: l('The office replied', 'कार्यालयाचे उत्तर आले') })
    }
    // Those with a usable answer or instruction have mostly sent their correction. Some are already finished.
    const step = asks ? (answered ? slot : -1) : slot
    const canSend = (answered && !['visit', 'wait'].includes(c.reply?.direct?.kind ?? '')) || (!asks && !c.remark.code?.startsWith('C07'))
    if (canSend && step % 3 !== 0) {
      c.viewed = true; c.receipt = `RCPT-${7000 + k * 3}`; c.stage = step % 3 === 1 ? 'resubmitted' : 'issued'
      const said = c.reply?.direct
      if (said?.kind === 'entry') c.fix = { entry: marathi ? said.detail.mr : said.detail.en, value: marathi ? 'आधार कार्डाप्रमाणे' : 'As on the Aadhaar card' }
      else c.replacement = 'full'
      c.timeline.push({ at: short(day(Math.max(0, replied - 1))), by: 'applicant', text: l('Applicant confirmed and resubmitted', 'अर्जदाराने खात्री करून पुन्हा सादर केला') })
      if (c.stage === 'issued') { c.desk = 2; c.timeline.push({ at: short(TODAY), by: 'officer', text: l('Certificate issued', 'प्रमाणपत्र तयार आहे') }) }
    }
    return c
  })
}
