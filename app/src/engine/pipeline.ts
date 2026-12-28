import type { AssistLayer, AssistResult, Field, L, OfficerText, Outcome, Rule, Service } from './types'
import { questionFor, redact, readerAssist } from './assist'
import { PROBLEMS } from '../reader/problems'
import { papersIn } from '../reader/compose'
import { plainAsk, scopeOf } from '../reader/scope'
import { covers, live } from './rules'
import { introduced, norm, phrase, unsupported, validate } from './validate'

export interface DecideInput {
  officer: OfficerText
  service: Service
  field: Field
  rules: Rule[]
  today: string
  assist?: AssistLayer
  skipGuard?: boolean
}

export const MISSING_INCOME: L = {
  en: 'The officer has said that the income proof is insufficient, but has not specified whether the document itself is unsuitable or whether the uploaded copy needs correction.',
  mr: 'उत्पन्नाचा पुरावा अपुरा आहे. अधिकाऱ्याने नेमकी कोणती दुरुस्ती हवी आहे हे सांगितलेले नाही.',
}
const MISSING_ANY: L = {
  en: 'The remark does not give one clear correction that we can match to an approved instruction.',
  mr: 'या शेऱ्यातून मंजूर सूचनेशी जुळणारी एक स्पष्ट दुरुस्ती समजत नाही.',
}

const isText = (l: unknown): l is L => typeof (l as L)?.en === 'string' && typeof (l as L)?.mr === 'string'
/** A real model can fail or answer in the wrong shape. Either way nothing it said is used. */
function safely(run: () => AssistResult): AssistResult | null {
  try {
    const a = run()
    return a && Array.isArray(a.quotes) && a.quotes.every(q => typeof q === 'string') && isText(a.explanation) && isText(a.draftQuestion) && (a.missing === undefined || isText(a.missing)) && (a.action === null || (typeof a.action === 'string' && !!a.explanation.en.trim() && !!a.explanation.mr.trim())) ? a : null
  } catch { return null }
}

/**
 * The one entry point. Citizen screens, the review console and the release tests all call it,
 * and its result is never stored, so a rule change reaches every screen at once.
 */
export function decide(i: DecideInput): Outcome {
  const rules = live(i.rules)
  const remark = redact(i.officer.text)
  const standard = questionFor(i.field)
  /** Prefers a rule written for this exact service and part. If there is none, the checks say what is wrong. */
  const fitting = (r: Rule[]) => { const own = r.filter(x => x.service === i.service && covers(x, i.field)); return own.length ? own : r }
  const ask = (aiUsed: boolean, draft: L = standard, missing?: L, a?: AssistResult): Outcome => ({
    kind: 'ask', aiUsed, draft, problem: a?.problem && a.problem in PROBLEMS ? a.problem : 'vague', sure: a?.sure ?? 0, problems: a?.problems ?? [a?.problem ?? 'vague'],
    lines: draft === a?.draftQuestion && a.lines ? a.lines : [{ q: draft }], steps: a?.steps ?? PROBLEMS[a?.problem ?? 'vague'].steps,
    missing: missing ?? (norm(i.officer.text).includes('income proof insufficient') || i.officer.text.includes('पुरावा अपुरा') ? MISSING_INCOME : MISSING_ANY),
  })
  const base = { service: i.service, field: i.field, today: i.today, remark }

  // Known code: fixed rule, no AI call, but every rule check still applies.
  if (i.officer.code) {
    const found = fitting(rules.filter(r => r.code === i.officer.code))
    if (found.length) {
      const label = found[0].codeLabel ?? ''
      const extra = norm(i.officer.text).replace(norm(i.officer.code), '').replace(norm(label), '').replace(/[\s.:,।-]/g, '')
      if (extra) return ask(false) // the officer added something the code does not cover
      const v = validate({ ...base, rules: found })
      return v.ok
        ? { kind: 'rule', aiUsed: false, rule: found[0], checks: v.checks }
        : { kind: 'withheld', aiUsed: false, rule: found[0], checks: v.checks, failed: v.failed }
    }
  }

  // A remark that Revenue has already approved an instruction for, word for word. No AI call here either.
  const known = fitting(rules.filter(r => r.phrases?.includes(phrase(i.officer.text))))
  if (known.length) {
    const v = validate({ ...base, rules: known })
    if (v.ok) return { kind: 'rule', aiUsed: false, rule: known[0], checks: v.checks }
    if (v.failed.includes('field')) return ask(false) // approved for another part of the application
    return { kind: 'withheld', aiUsed: false, rule: known[0], checks: v.checks, failed: v.failed }
  }

  // What is said to be in order, or must not be done, is never explained as a fault.
  const scope = i.assist ? { kind: 'plain' as const } : scopeOf(remark, i.field)
  if (scope.kind === 'unclear' || scope.kind === 'elsewhere') {
    const { missing, draft } = plainAsk(scope)
    return { kind: 'ask', unread: true, aiUsed: false, missing, draft, lines: [{ q: draft }], steps: [], problem: 'vague', problems: ['vague'], sure: 0 }
  }
  // Checks below still see the whole remark, so a rule can only be shown when every word of it fits.
  const a = safely(() => (i.assist ?? readerAssist).interpret({ remark: scope.kind === 'part' ? scope.text : remark, field: i.field, rules }))
  if (!a) return { kind: 'withheld', aiUsed: true, checks: [{ id: 'answer', pass: false }], failed: ['answer'] }
  // “Pay slip” and “the salary slip” are the same paper, so the names used in the draft count as the officer’s own.
  const draftIsSafe = introduced([a.draftQuestion, ...(a.missing ? [a.missing] : [])], [i.officer.text, ...papersIn(remark).flatMap(p => [p.en, p.mr])].join(' ')).length === 0
  const draft = draftIsSafe ? a.draftQuestion : standard
  const missing = draftIsSafe ? a.missing : undefined
  const sameAction = fitting(rules.filter(r => a.action && r.action === a.action && r.evidence.length))
  if (!sameAction.length || a.action === 'ask_officer') {
    // No rule covers this. Ask, unless the AI text itself carries a cost, document, date or approval.
    return unsupported([a.explanation], undefined, remark).length
      ? { kind: 'withheld', aiUsed: true, checks: [{ id: 'guard', pass: false }], failed: ['guard'] }
      : ask(true, draft, missing, a)
  }

  // Rules are found by action first, so the checks can report a wrong service or field.
  const v = validate({ ...base, rules: sameAction, assist: a, skipGuard: i.skipGuard })
  if (v.ok) {
    return {
      kind: 'explain', aiUsed: true, rule: sameAction[0], checks: v.checks, quotes: a.quotes,
      explanation: a.explanation, bypassed: v.checks.some(c => c.bypassed),
    }
  }
  // The rule is sound but the officer's words do not clearly support it: ask, do not alert staff.
  if (v.failed.length === 1 && v.failed[0] === 'evidence') return ask(true, draft, a.problems && a.problems.length > 1 ? missing : undefined, a)
  return { kind: 'withheld', aiUsed: true, rule: sameAction[0], checks: v.checks, failed: v.failed }
}
