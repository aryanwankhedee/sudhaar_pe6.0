import { covers } from './rules'
import type { AssistResult, Check, CheckId, Field, L, Rule, Service, ValidationResult } from './types'

/** LAYER B. Deterministic. Never calls Layer A, never repairs an answer, never suggests a substitute. */

export const norm = (s: string) =>
  s.normalize('NFC').toLowerCase().replace(/[“”"']/g, '').replace(/\s+/g, ' ').trim()

/** A remark reduced to its words, so that capitals, spacing and full stops do not matter. */
export const phrase = (s: string) => norm(s).replace(/[.,:;!।]+/g, ' ').replace(/\s+/g, ' ').trim()

/** Things advice must not introduce on its own. Lists are explicit because \b does not work in Devanagari. */
const CONCEPTS: { id: string; terms: string[] }[] = [
  { id: 'payment', terms: ['₹', ' rs', ' inr', 'rupee', ' fee', 'pay ', 'payment', ' paid', 'buy ', 'purchase', 'challan', ' cost', 'charge', ' फी ', 'शुल्क', 'पैसे', 'रुपये', 'रु.', 'विकत', 'खरेदी', 'भरणा', 'खर्च येईल'] },
  { id: 'affidavit', terms: ['affidavit', 'stamp paper', 'notaris', 'notary', 'शपथपत्र', 'प्रतिज्ञापत्र', 'मुद्रांक', 'स्टॅम्प'] },
  { id: 'other document', terms: ['upload a different', 'send a different', 'attach a different', 'upload another', 'send another', 'attach another', 'वेगळे कागदपत्र जोडा', 'वेगळे कागदपत्र पाठवा', 'दुसरे कागदपत्र', 'हमीपत्र', 'आधारकार्ड', 'salary slip', 'bank statement', 'bank passbook', 'passbook', 'tax return', ' itr', 'caste', 'domicile', 'certificate', 'voter', 'licence', 'license', 'electricity bill', 'दाखला', 'प्रमाणपत्र', 'ओळखपत्र', 'form 16', 'ration card', 'aadhaar', 'pan card', '7/12', 'पगारपत्रक', 'बँक पासबुक', 'बँक खाते', 'रेशन कार्ड', 'शिधापत्रिका', 'आधार कार्ड', 'सातबारा'] },
  { id: 'deadline', terms: ['deadline', 'last date', 'within ', ' days', ' hours', ' week', 'tomorrow', 'today', 'immediately', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'january', 'february', 'march', 'april', ' june', ' july', 'august', 'september', 'october', 'november', 'december', 'तारीख', 'दिवसा', 'दिवसां', 'आठवड', 'उद्या', 'ताबडतोब', 'मुदत'] },
  { id: 'approval', terms: ['be approved', 'get approved', 'is approved', 'been approved', 'will be issued', 'you are eligible', 'guarantee', 'अर्ज मंजूर', 'मंजूर होईल', 'मंजूर झाला', 'पात्र आहात', 'प्रमाणपत्र मिळेल'] },
]
export const concepts = (text: string) => {
  const t = ` ${norm(text)} `
  const found = CONCEPTS.filter(c => c.terms.some(x => t.includes(x))).map(c => c.id)
  // Amounts, dates and form numbers all need digits. Plain-language guidance here never does.
  return /[0-9०-९]/.test(t) ? [...found, 'number'] : found
}

/**
 * Cost, document, deadline and approval guard. A term passes only if BOTH the approved rule
 * and the officer's own words contain it, so an out-of-date rule cannot add a cost by itself.
 */
export function unsupported(shown: L[], rule: Rule | undefined, remark: string): string[] {
  const inRemark = concepts(remark)
  const inRule = rule ? concepts(rule.instruction.en + ' ' + rule.instruction.mr) : []
  const found = new Set(shown.flatMap(l => [...concepts(l.en), ...concepts(l.mr)]))
  return [...found].filter(c => !(inRemark.includes(c) && inRule.includes(c)))
}

/** A drafted question may mention what the officer already mentioned, and nothing else. */
export const introduced = (shown: L[], remark: string) => {
  const inRemark = concepts(remark)
  return shown.flatMap(l => [...concepts(l.en), ...concepts(l.mr)]).filter(c => !inRemark.includes(c))
}

/** Filler words that change nothing about the request. Anything else in a remark is treated as a second request. */
const HARMLESS = new Set(words(`the a an of is are was has been please kindly again to this that your in it uploaded upload submit re send resend give need needs needed
  bottom top left right upper lower edge side part corner page pages copy scan scanned image file same income proof document show shows showing
  खालची खालचा वरची वरचा डावी उजवी कडा बाजू भाग कोपरा पान पानाचा पानाची पानाचे प्रत स्कॅन कागदपत्र कागदपत्राची पुरावा पुराव्याची त्याच याच तेच
  उत्पन्नाचा उत्पन्नाच्या आहे गेले गेली गेला कृपया पुन्हा पाठवा अपलोड करा द्या हवे हवी दिसेल अशी असे वाचता येईल कागदपत्राचे पुराव्याचे`))
/** Naming the flagged document adds nothing new. Naming a different one does. */
const OWN: Partial<Record<Field, string[]>> = {
  identity_proof: ['identity', 'id', 'ओळखीचा', 'ओळखीच्या'], address_proof: ['address', 'residence', 'पत्त्याचा', 'पत्त्याच्या'],
  age_proof: ['age', 'वयाचा', 'वयाच्या'], self_declaration: ['self', 'declaration', 'self-declaration', 'स्वघोषणापत्र', 'स्वघोषणापत्राची'],
}
function words(s: string) { return s.split(/[\s.,;:!?।()/-]+/).filter(Boolean) }

/** Fails closed: the quotes must cover the whole remark, name this rule's evidence, and leave nothing unexplained. */
export function fullyUnderstood(remark: string, quotes: string[], rule: Rule, field: Field): boolean {
  const covered = words(quotes.reduce((r, q) => r.replace(q, ' '), remark)).length === 0
  let text = ` ${words(remark).join(' ')} `, hits = 0
  for (const e of [...rule.evidence].sort((a, b) => b.length - a.length)) {
    const phrase = ` ${norm(e)} `
    while (text.includes(phrase)) { text = text.replace(phrase, ' '); hits++ }
  }
  return covered && hits > 0 && !remark.includes('?') && words(text).every(w => HARMLESS.has(w) || !!OWN[field]?.includes(w))
}

export interface ValidateInput {
  rules: Rule[]          // every live rule that matched the code or proposed action
  service: Service
  field: Field
  today: string
  remark: string         // redacted
  assist?: AssistResult  // present only on the AI path
  /** Seeded recovery case only. Never set by the release tests or any other case. */
  skipGuard?: boolean
}

export function validate(i: ValidateInput): ValidationResult {
  const rule = i.rules[0]
  const checks: Check[] = []
  const add = (id: CheckId, pass: boolean, bypassed?: boolean) => checks.push({ id, pass, bypassed })

  add('match', i.rules.length === 1)
  if (rule) {
    add('service', rule.service === i.service)
    add('field', covers(rule, i.field))
    add('action', !i.assist || i.assist.action === rule.action)
    add('approval', rule.approval === 'approved')
    add('status', rule.status === 'active')
    add('effective', !!rule.effective && rule.effective <= i.today)
    add('expiry', rule.expiry === null || rule.expiry >= i.today)
    add('source', rule.source.check === 'verified')
    if (i.assist) {
      const remark = norm(i.remark)
      const quotes = i.assist.quotes.map(norm)
      add('quote', quotes.length > 0 && quotes.every(q => q.length > 2 && remark.includes(q)))
      add('evidence', fullyUnderstood(remark, quotes, rule, i.field))
    }
    const shown = [rule.instruction, ...(i.assist ? [i.assist.explanation] : [])]
    const clean = unsupported(shown, rule, i.remark).length === 0
    add('guard', clean || !!i.skipGuard, !clean && !!i.skipGuard)
  }
  const failed = checks.filter(c => !c.pass).map(c => c.id)
  return { ok: failed.length === 0, checks, failed }
}
