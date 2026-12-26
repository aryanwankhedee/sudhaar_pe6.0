import type { Application, Desk } from '../engine/types'
import { addDays, newCase, short } from '../engine/cases'
import { decide } from '../engine/pipeline'
import { reply, type Reply } from '../engine/replies'
import { RULES, TODAY } from '../engine/rules'
import { NEEDS, ROWS, none } from './rows'

/** Small seeded generator, so the set never changes between visits. */
function random(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

const l = (en: string, mr: string) => ({ en, mr })
/** 120 made-up applications, the same every time, used by the tests. They are never shown in the service. */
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
