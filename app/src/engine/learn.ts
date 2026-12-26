import type { Application, CaseId, Field, Rule } from './types'
import type { Reply } from './replies'
import { asOfficerText } from './cases'
import { decide } from './pipeline'
import { REUSABLE } from './replies'
import { TODAY } from './rules'
import { phrase } from './validate'

/**
 * Looks for remarks that keep causing the same question, and for answers officers keep repeating.
 * It counts exact wording only. It never writes an instruction and never switches one on.
 */
export const NEEDED = 6, AGREE = 0.9

export interface RemarkReport {
  key: string
  text: string
  field: Field
  /** Applications that carried this remark, and how many of them needed a question. */
  used: number
  asked: number
  /** What officers answered, most common first, with one of those answers in full. */
  answers: { text: string; n: number; reply: Reply }[]
  answered: number
  /** What an applicant with this remark meets today. */
  now: 'rule' | 'explain' | 'ask' | 'withheld'
  /** Applications still waiting on exactly this point. */
  open: CaseId[]
  verdict: 'ready' | 'more' | 'differs' | 'specific' | 'clear' | 'proposed'
}

export function remarkReports(all: Application[], rules: Rule[]): RemarkReport[] {
  const cases = all.filter(c => c.remark.text)
  const groups = new Map<string, { text: string; fields: Field[]; cases: Set<CaseId>; asked: Set<CaseId>; answers: Map<string, { n: number; reply: Reply }>; open: CaseId[] }>()
  const at = (text: string, field: Field) => {
    const key = phrase(text)
    if (!groups.has(key)) groups.set(key, { text, fields: [], cases: new Set(), asked: new Set(), answers: new Map(), open: [] })
    const g = groups.get(key)!
    g.fields.push(field)
    return g
  }
  const count = (g: ReturnType<typeof at>, reply: Reply) => { const text = reply.text.reading.en || reply.text.text; g.answers.set(text, { n: (g.answers.get(text)?.n ?? 0) + 1, reply }) }
  for (const c of cases) {
    const g = at(c.remark.text, c.field)
    g.cases.add(c.id)
    if (c.sent) g.asked.add(c.id)
    if (c.reply && c.sent) count(g, { text: c.reply.text, direct: c.reply.direct })
    if (c.stage === 'returned' || c.stage === 'sent') g.open.push(c.id)
    for (const e of c.earlier) { const old = at(e.remark, c.field); old.cases.add(c.id); old.asked.add(c.id); count(old, { text: e.reply, direct: e.direct }) }
  }
  return [...groups].map(([key, g]): RemarkReport => {
    const field = most(g.fields), answers = [...g.answers].map(([text, a]) => ({ text, ...a })).sort((a, b) => b.n - a.n)
    const answered = answers.reduce((n, a) => n + a.n, 0), top = answers[0]
    const now = decide({ officer: asOfficerText(g.text), service: 'income_certificate', field, rules, today: TODAY }).kind
    const reusable = !!top && REUSABLE.some(r => r.answer.en === top.text)
    const verdict = rules.some(r => r.status === 'draft' && r.phrases?.includes(key)) ? 'proposed' : now !== 'ask' ? 'clear'
      : !top || answered < NEEDED ? 'more' : top.n / answered < AGREE ? 'differs' : reusable ? 'ready' : 'specific'
    return { key, text: g.text, field, used: g.cases.size, asked: g.asked.size, answers, answered, now, open: g.open, verdict }
  }).sort((a, b) => b.asked - a.asked || b.used - a.used)
}
const most = <T,>(xs: T[]) => [...new Set(xs)].sort((a, b) => xs.filter(x => x === b).length - xs.filter(x => x === a).length)[0]
