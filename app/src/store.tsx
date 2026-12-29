import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type Dispatch, type ReactNode } from 'react'
import type { ActionId, Application, Field, Form, CaseId, Desk, Direct, FailureType, Incident, L, Lang, LocalFile, OfficerText, Outcome, Rule, TimelineEvent } from './engine/types'
import { ALL_DESKS, EXAMPLES, FIELDS, addDays, asOfficerText, deskName, directOf, isSeeded, isExample, newCase, short, type NewCase } from './engine/cases'
import { TODAY, RULES, latest, withFailure } from './engine/rules'
import { decide } from './engine/pipeline'
import { seededAssist } from './engine/assist'
import { runReleaseTests } from './engine/releaseTests'
import { remarkReports, type RemarkReport } from './engine/learn'
import { REUSABLE } from './engine/replies'
import { LOOKS_FINE } from './reader/problems'

export type Route = 'home' | 'services' | 'service' | 'apply' | 'mine' | 'add' | 'application' | 'ask' | 'correct' | 'slip' | 'help' | 'how' | 'assisted' | 'office' | 'console' | 'together'
export type AssistStep = 'start' | 'permission' | 'new' | 'read' | 'alert' | 'away' | 'permission2' | 'reply' | 'entry' | 'correct' | 'receipt'

/** The shared-computer session. Clearing it never touches the case record. */
export interface Session {
  step: AssistStep
  caseId: CaseId | null
  /** The exact references read back, so a new receipt has to be handed over again. */
  handedOver: string
  /** Outage time is kept apart from correction time. Millisecond timestamps, in memory only. */
  clock: { since: number; down: boolean; work: number; outage: number } | null
}
export interface FailedCheck { key: string; at: string; caseRef: string; rule: string; reason: string }
export interface Exposure { caseId: CaseId; caseRef: string; ruleId: string; version: number; at: string }

/** What one person has on their own screen. Everything else in the state is shared by everyone. */
export interface View {
  lang: Lang
  route: Route
  /** The application the applicant has open. */
  scenario: CaseId | null
  /** The service page the applicant has open. */
  service?: string
  /** The application just submitted from this screen, until the applicant has seen the confirmation. */
  sentNow?: CaseId
  /** Where the citizen was when the view changed to staff, so coming back does not start again. */
  left?: Pick<View, 'route' | 'scenario'>
  session: Session
  /** The language remarks, questions and replies are read in. Null shows each one as it was written. */
  readIn: Lang | null
}
/** The two screens shown next to each other in the side-by-side view. */
export type Pane = 'phone' | 'staff'

export interface State extends View {
  /** True while the example applications are loaded. Everything else starts empty. */
  examples: boolean
  failure: FailureType
  cases: Record<CaseId, Application>
  rules: Rule[]
  incidents: Incident[]
  failedChecks: FailedCheck[]
  exposures: Exposure[]
  seq: number
  panes: Record<Pane, View>
  /** The office can take back its last step until the next one. */
  undo?: { before: Application; key: number }
}

const NO_SESSION: Session = { step: 'start', caseId: null, handedOver: '', clock: null }
export const initial = (lang: Lang = 'en', route: Route = 'home'): State => ({
  lang, route, scenario: null, readIn: null, examples: false, failure: 'expiry', cases: {}, rules: RULES,
  incidents: [], failedChecks: [], exposures: [], session: NO_SESSION, seq: 0,
  panes: { phone: { lang, route: 'home', scenario: null, session: NO_SESSION, readIn: null }, staff: { lang: 'en', route: 'office', scenario: null, session: NO_SESSION, readIn: null } },
})
export const withExamples = (s: State = initial()): State => ({ ...s, examples: true, cases: { ...EXAMPLES(), ...s.cases } })

export type Action =
  | { t: 'reset' } | { t: 'lang'; lang: Lang } | { t: 'readIn'; lang: Lang } | { t: 'go'; route: Route; service?: string }
  /** A page opened by its address, with the application or service named in it. */
  | { t: 'open'; route: Route; at: string }
  /** Back to the citizen's own page, where they left it. */
  | { t: 'citizen' }
  /** The confirmation has been read. */
  | { t: 'seen' }
  | { t: 'scenario'; id: CaseId } | { t: 'examples'; on: boolean }
  | { t: 'add'; form: NewCase; via: Application['via'] } | { t: 'details'; id: CaseId; patch: Partial<Pick<Application, 'applied' | 'returned' | 'needBy' | 'needFor' | 'attached' | 'desk'>> }
  | { t: 'seems'; id: CaseId; as: 'found' | 'fine' | 'unsure' }
  | { t: 'settle'; ref: string; text: OfficerText; direct: Direct }
  | { t: 'apply'; form: Form; needBy?: string; needFor?: string }
  | { t: 'attach'; id: CaseId; file?: LocalFile } | { t: 'fix'; id: CaseId; fix: Application['fix'] } | { t: 'answer'; id: CaseId; text: OfficerText; direct?: Direct }
  | { t: 'accept'; id: CaseId } | { t: 'sendBack'; id: CaseId; remark: OfficerText; direct?: Direct; field?: Field } | { t: 'newSession' } | { t: 'failure'; type: FailureType }
  | { t: 'view'; id: CaseId } | { t: 'observe'; id: CaseId }
  | { t: 'draft'; id: CaseId; lang: Lang; text: string } | { t: 'send'; id: CaseId; text: string; edited: boolean }
  | { t: 'found'; id: CaseId; step: number; on: boolean }
  | { t: 'usual'; id: CaseId; on: boolean }
  | { t: 'pick'; id: CaseId; page?: 'full' | 'other' } | { t: 'resubmit'; id: CaseId }
  | { t: 'report'; id: CaseId; viaOperator: boolean } | { t: 'reason'; ref: string; reason: string; spent: boolean }
  | { t: 'sms'; id: CaseId; on: boolean } | { t: 'session'; patch: Partial<Session> } | { t: 'openCase'; id: CaseId } | { t: 'clearSession' }
  | { t: 'clock'; now: number; down?: boolean }
  | { t: 'incident'; ref: string; do: 'review' | 'escalate' | 'disable' | 'alert' | 'retest' | 'approve' }
  | { t: 'correct'; ref: string; choice: 'ask' | 'keep' | 'reissue' }
  | { t: 'undo' }
  | { t: 'propose'; key: string } | { t: 'tryRule'; id: string } | { t: 'approveRule'; id: string; source: string } | { t: 'dropRule'; id: string }
  /** Runs an action as one of the two side-by-side screens. */
  | { t: 'pane'; pane: Pane; a: Action }

const stamp = () => {
  const d = new Date(), two = (n: number) => String(n).padStart(2, '0')
  return `${short(`${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`)}, ${two(d.getHours())}:${two(d.getMinutes())}`
}

/** Guidance for a case right now. Always computed from the live registry, never stored. */
export function outcomeFor(s: State, id: CaseId, use: 'remark' | 'auto' = 'auto'): Outcome {
  const c = s.cases[id]
  const officer = use === 'auto' && c.reply ? c.reply.text : c.remark
  const seeded = isSeeded(id) && c.returns === 1 && !(use === 'auto' && c.reply)
  return decide({
    officer, service: c.service, field: c.field, today: TODAY,
    rules: id === 'expired' ? withFailure(s.rules, s.failure) : s.rules,
    assist: seeded ? seededAssist : undefined,
    skipGuard: seeded,
  })
}

/** True only while the guidance on screen is the exact rule version this applicant reported. */
export const isReported = (s: State, id: CaseId, o: Outcome) => {
  const i = s.incidents.find(x => x.ref === s.cases[id].reviewRef)
  return !!i && (o.kind === 'rule' || o.kind === 'explain') && o.rule.id === i.ruleId && o.rule.version === i.ruleVersion
}
/** The approved instruction may be followed: it is current, it was checked, and nobody has reported it. */
export const isGuided = (s: State, id: CaseId, o = outcomeFor(s, id)) => !directOf(s.cases[id]) && (o.kind === 'rule' || (o.kind === 'explain' && !o.bypassed)) && !isReported(s, id, o)

/**
 * The one check on a correction, whoever asked for it: a rule, the reviewing officer or the review team. The page uses
 * it to show what is wrong and the submit step uses it again, so a wrong document cannot get through either way.
 */
export function correctionFor(s: State, id: CaseId) {
  const c = s.cases[id], direct = c.usualRoute ? undefined : directOf(c), guided = !c.usualRoute && isGuided(s, id)
  const asked = direct?.kind === 'document' || direct?.kind === 'entry' ? direct : undefined
  const keepsDocument = guided || !!asked?.same, wrongDocument = keepsDocument && !c.file && c.replacement === 'other'
  const chosen = !!c.file || !!c.replacement || (!!c.fix?.entry.trim() && !!c.fix.value.trim())
  const open = c.stage === 'returned' || c.stage === 'replied'
  return { asked, guided, keepsDocument, wrongDocument, ready: open && chosen && !wrongDocument && (c.usualRoute || guided || !!asked) }
}

/** Changes when anything the applicant confirmed has changed, so an old tick never counts for something new. */
export function confirming(s: State, id: CaseId) {
  const c = s.cases[id], o = outcomeFor(s, id), rule = o.kind === 'rule' || o.kind === 'explain' ? `${o.rule.id}v${o.rule.version}` : o.kind
  return [id, c.remark.text, c.reply?.text.text, c.reply?.at, c.earlier.length, rule, c.usualRoute, c.replacement, c.file?.url, c.fix?.entry, c.fix?.value].join('|')
}

/** An applicant may ask again when the officer's reply gives them nothing they can safely follow. */
export const canAskAgain = (s: State, id: CaseId) => {
  const o = outcomeFor(s, id)
  return s.cases[id].stage === 'replied' && (!!directOf(s.cases[id]) || o.kind === 'withheld' || o.kind === 'ask' || isReported(s, id, o))
}

export const CHECK_NAMES: Record<string, L> = {
  match: { en: 'One approved instruction matches', mr: 'एकच मंजूर सूचना जुळते' },
  service: { en: 'Right service', mr: 'योग्य सेवा' },
  field: { en: 'Right part of the application', mr: 'अर्जातील योग्य भाग' },
  action: { en: 'Correction is on the approved list', mr: 'दुरुस्ती मंजूर यादीत आहे' },
  approval: { en: 'Marked approved in the rule registry', mr: 'नियम नोंदीत मंजूर दाखवलेली' },
  status: { en: 'Switched on', mr: 'सध्या सुरू आहे' },
  effective: { en: 'Already in force', mr: 'लागू झालेली आहे' },
  expiry: { en: 'Not expired', mr: 'मुदत संपलेली नाही' },
  source: { en: 'Source confirmed', mr: 'स्रोत पडताळलेला आहे' },
  quote: { en: 'Quote matches the officer’s words', mr: 'दाखवलेले शब्द अधिकाऱ्याच्या शब्दांशी जुळतात' },
  evidence: { en: 'Every word of the remark fits this rule', mr: 'शेऱ्यातील सर्व शब्द या नियमाशी जुळतात' },
  answer: { en: 'AI answer is complete', mr: 'AI चे उत्तर पूर्ण आहे' },
  guard: { en: 'Adds no cost, document or date', mr: 'नवीन खर्च, कागदपत्र किंवा तारीख सांगत नाही' },
}
export const FAIL_REASON: Record<string, L> = {
  match: { en: 'We could not match this to one approved instruction.', mr: 'यासाठी एकच मंजूर सूचना सापडली नाही.' },
  service: { en: 'The instruction we found is for a different service.', mr: 'सापडलेली सूचना दुसऱ्या सेवेसाठी आहे.' },
  field: { en: 'The instruction we found is for a different part of the application.', mr: 'सापडलेली सूचना अर्जातील दुसऱ्या भागासाठी आहे.' },
  action: { en: 'The approved instruction does not include this correction.', mr: 'मंजूर सूचनेत ही दुरुस्ती नाही.' },
  approval: { en: 'The instruction has not been approved.', mr: 'ही सूचना मंजूर झालेली नाही.' },
  status: { en: 'Staff have switched this instruction off while they check it.', mr: 'तपासणीसाठी ही सूचना बंद ठेवली आहे.' },
  effective: { en: 'The instruction is not in force yet.', mr: 'ही सूचना अजून लागू झालेली नाही.' },
  expiry: { en: 'The instruction we found has expired.', mr: 'सापडलेल्या सूचनेची मुदत संपली आहे.' },
  source: { en: 'We could not confirm the source of this instruction.', mr: 'या सूचनेचा स्रोत पडताळता आला नाही.' },
  quote: { en: 'The explanation did not match the officer’s words.', mr: 'स्पष्टीकरण अधिकाऱ्याच्या शब्दांशी जुळले नाही.' },
  answer: { en: 'The explanation could not be used.', mr: 'स्पष्टीकरण वापरता आले नाही.' },
  evidence: { en: 'The officer’s words do not clearly support one correction.', mr: 'अधिकाऱ्याच्या शब्दांतून एकच दुरुस्ती स्पष्ट होत नाही.' },
  guard: { en: 'It would add a cost, document or date the officer did not mention.', mr: 'अधिकाऱ्याने न सांगितलेला खर्च, कागदपत्र किंवा तारीख त्यात आहे.' },
}

/** True while the next step belongs to the tehsil office, not the applicant. */
export const withOffice = (c: Application) => c.stage === 'sent' || c.stage === 'resubmitted' || (c.stage !== 'issued' && ['visit', 'wait'].includes(directOf(c)?.kind ?? ''))
export const SMS_TEXT: L = { en: 'A reply to your application is ready. Sign in to view it.', mr: 'तुमच्या अर्जाबाबत उत्तर आले आहे. पाहण्यासाठी साइन इन करा.' }

/** Moves a finished question and reply into the case history before a new question goes out. */
const archive = (c: Application): Partial<Application> =>
  c.reply && c.sent ? { earlier: [...c.earlier, { question: c.sent.text, reply: c.reply.text, direct: c.reply.direct, at: c.reply.at, remark: c.remark.text }], reply: undefined } : {}

/** Anything chosen or typed but not sent. */
const CLEAR = { draft: {}, found: undefined, replacement: undefined, file: undefined, fix: undefined, usualRoute: false } as const

const viewOf = ({ lang, route, scenario, service, sentNow, left, session, readIn }: View): View => ({ lang, route, scenario, service, sentNow, left, session, readIn })
/** Steps of the office that can be taken back. */
const OFFICE_STEPS = ['answer', 'accept', 'sendBack'] as const

function reduce(s: State, a: Action): State {
  if (a.t === 'pane') {
    const next = reduce({ ...s, ...s.panes[a.pane] }, a.a)
    // Clearing everything resets both screens. Anything else changes only the screen it happened on.
    return a.a.t === 'reset' ? { ...next, ...viewOf(s) } : { ...next, ...viewOf(s), panes: { ...next.panes, [a.pane]: viewOf(next) } }
  }
  const next = step(s, a)
  // Once the applicant has acted on it, the office can no longer take its step back.
  if (next !== s && next.undo && 'id' in a && a.id === next.undo.before.id && ['send', 'attach', 'pick', 'fix', 'resubmit', 'report'].includes(a.t)) return { ...next, undo: undefined }
  if (!(OFFICE_STEPS as readonly string[]).includes(a.t) || next === s || !('id' in a)) return next
  return { ...next, seq: next.seq + 1, undo: { before: s.cases[a.id], key: next.seq + 1 } }
}

const STAFF_VIEWS: Route[] = ['assisted', 'office', 'console', 'together']
/** Changing who is looking never moves the citizen. Side by side opens the phone on the page they were on. */
function leave(s: State, next: State): State {
  const was = STAFF_VIEWS.includes(s.route), now = STAFF_VIEWS.includes(next.route)
  if (was === now && s.route !== 'together' && next.route !== 'together') return next
  const left = s.route === 'together' && next.route !== 'together' ? { route: s.panes.phone.route, scenario: s.panes.phone.scenario } : was ? s.left : { route: s.route, scenario: s.scenario }
  const out = { ...next, left: now ? left : undefined }
  return next.route === 'together' && s.route !== 'together' && left ? { ...out, panes: { ...s.panes, phone: { ...s.panes.phone, ...left, lang: s.lang, service: s.service } } } : out
}

function step(s: State, a: Action): State {
  const at = stamp()
  const ev = (by: TimelineEvent['by'], en: string, mr: string): TimelineEvent => ({ at, by, text: { en, mr } })
  const patch = (id: CaseId, p: Partial<Application>, ...events: TimelineEvent[]): State => {
    const c = s.cases[id]
    return { ...s, cases: { ...s.cases, [id]: { ...c, ...p, timeline: [...c.timeline, ...events] } } }
  }
  const setIncident = (ref: string, p: Partial<Incident>, who: string, text: string, rules = s.rules): State => ({
    ...s, rules, incidents: s.incidents.map(i => (i.ref === ref ? { ...i, ...p, log: [...i.log, { at, who, text }] } : i)),
  })

  switch (a.t) {
    case 'reset': return s.examples ? withExamples(initial(s.lang, 'home')) : initial(s.lang, 'home')
    case 'undo': return s.undo ? { ...s, undo: undefined, cases: { ...s.cases, [s.undo.before.id]: s.undo.before } } : s
    case 'propose': {
      const r = remarkReports(Object.values(s.cases), s.rules).find(x => x.key === a.key), same = r && REUSABLE.find(x => x.answer.en === r.answers[0]?.text)
      if (r?.verdict !== 'ready' || !same) return s
      const rule: Rule = {
        id: `RULE-${Math.max(...s.rules.map(x => Number(x.id.slice(5)))) + 1}`, version: 1, title: same.title, service: 'income_certificate', field: r.field, action: same.action,
        instruction: same.instruction, evidence: [], phrases: [r.key], origin: { remark: r.text, answer: r.answers[0].text, same: r.answers[0].n, of: r.answered },
        source: { ref: '', date: TODAY, check: 'failed' }, effective: TODAY, expiry: addDays(TODAY, 365), approval: 'pending', status: 'draft',
      }
      return { ...s, rules: [...s.rules, rule] }
    }
    case 'tryRule': return { ...s, rules: s.rules.map(r => r.id === a.id && r.status === 'draft' ? { ...r, tried: tryDraft(r) } : r) }
    case 'approveRule': {
      // Only a draft that passed, and only with the name of the document it rests on.
      const ok = (r: Rule) => r.id === a.id && r.status === 'draft' && r.tried?.passed && a.source.trim().length > 2
      return { ...s, rules: s.rules.map(r => ok(r) ? { ...r, status: 'active', approval: 'approved', source: { ref: a.source.trim(), date: TODAY, check: 'verified' } } : r) }
    }
    case 'dropRule': return { ...s, rules: s.rules.filter(r => !(r.id === a.id && r.status === 'draft' && r.origin)) }
    case 'pane': return s
    case 'lang': return { ...s, lang: a.lang, readIn: null }
    case 'readIn': return { ...s, readIn: a.lang }
    case 'examples': return a.on ? withExamples(s) : { ...initial(s.lang, (['office', 'console', 'assisted'] as Route[]).includes(s.route) ? s.route : 'home'), seq: s.seq, cases: Object.fromEntries(Object.entries(s.cases).filter(([id]) => !isExample(id))) }
    case 'add': {
      const old = Object.values(s.cases).find(c => c.ref.toLowerCase() === a.form.ref.trim().toLowerCase())
      const open = (n: State, id: CaseId): State => a.via === 'online' ? { ...n, scenario: id, route: 'application' } : { ...n, session: { ...n.session, caseId: id, step: 'read' } }
      const back = a.form.returned ? short(a.form.returned) : at
      if (old) {
        if (old.remark.text === a.form.remark.trim() && old.field === a.form.field) return open(s, old.id)
        // Same application, new remark: it has come back again. Its questions, replies and history stay with it.
        const next = patch(old.id, { ...archive(old), ...CLEAR, sent: undefined, stage: 'returned', returns: old.returns + 1, remark: asOfficerText(a.form.remark), direct: undefined, field: a.form.field, proofType: FIELDS[a.form.field], viewed: false,
          ...(a.form.desk !== undefined && { desk: a.form.desk, deskKnown: true }), returned: a.form.returned }, { at: back, by: 'officer', text: { en: 'Returned again with a new remark', mr: 'नवीन शेऱ्यासह पुन्हा परत आला' } })
        return open(next, old.id)
      }
      const seq = s.seq + 1, id = `own-${seq}`
      return open({ ...s, seq, cases: { ...s.cases, [id]: newCase(id, a.form, a.via, back) } }, id)
    }
    case 'apply': {
      const seq = s.seq + 1, id = `own-${seq}`, now = short(TODAY)
      const c: Application = { ...newCase(id, { ref: `IC-${200 + seq}`, remark: '', field: 'income_proof', desk: 0, applied: TODAY, needBy: a.needBy, needFor: a.needFor, attached: a.form.docs.income_proof }, 'online', now),
        form: a.form, receipt: `RCPT-${4100 + seq * 7}`, stage: 'resubmitted', returns: 0, arrived: seq, timeline: [ev('applicant', 'Application submitted', 'अर्ज सादर केला')] }
      return { ...s, seq, scenario: id, sentNow: id, route: 'application', cases: { ...s.cases, [id]: c } }
    }
    case 'details': return patch(a.id, a.patch)
    case 'attach': return patch(a.id, { file: a.file }, ...(a.file ? [ev('applicant', 'Chose a new file. Not sent yet', 'नवीन फाइल निवडली. अजून पाठवलेली नाही')] : []))
    case 'fix': return patch(a.id, { fix: a.fix })
    case 'newSession': return { ...s, session: { ...NO_SESSION, step: 'permission' } }
    case 'go': return leave(s, { ...s, sentNow: undefined, route: a.route, service: a.service ?? s.service })
    case 'seen': return { ...s, sentNow: undefined, route: 'application' }
    case 'citizen': return s.left && STAFF_VIEWS.includes(s.route) ? { ...s, ...s.left } : { ...s, route: 'home' }
    case 'open': {
      const named = a.at ? Object.values(s.cases).find(c => c.ref.toLowerCase() === a.at.toLowerCase())?.id : undefined
      return leave(s, { ...s, route: a.route, ...(!ON_CASE.includes(a.route) && { sentNow: undefined }), ...(a.route === 'service' ? { service: a.at || s.service } : ON_CASE.includes(a.route) ? { scenario: named ?? s.scenario } : {}) })
    }
    case 'scenario': return { ...s, sentNow: undefined, scenario: a.id, route: 'application' }
    case 'failure': return { ...s, failure: a.type }
    case 'view': {
      if (s.cases[a.id].viewed) return s
      const o = outcomeFor(s, a.id)
      const text: Record<Outcome['kind'], [string, string]> = {
        rule: ['Approved instruction shown. AI not used', 'मंजूर सूचना दाखवली. AI वापरले नाही'],
        explain: isSeeded(a.id) ? ['AI suggestion shown', 'AI ची सूचना दाखवली'] : ['Explanation of the remark shown', 'शेऱ्याचे स्पष्टीकरण दाखवले'],
        ask: ['Remark was unclear. A question was drafted', 'शेरा अस्पष्ट होता. प्रश्नाचा मसुदा तयार केला'],
        withheld: ['Suggestion withheld after a failed check', 'नियम पडताळणीत न टिकल्याने सूचना दाखवली नाही'],
      }
      return patch(a.id, { viewed: true }, ev('sudhaar', ...text[o.kind]))
    }
    case 'observe': {
      // Records what a citizen screen actually showed. Runs once per case, rule version and reason.
      const c = s.cases[a.id], o = outcomeFor(s, a.id)
      if (directOf(c)) return s
      if (o.kind === 'withheld') {
        const rule = o.rule ? `${o.rule.id} v${o.rule.version}` : 'none'
        const key = [c.ref, rule, o.failed[0]].join('|')
        if (s.failedChecks.some(f => f.key === key)) return s
        return { ...s, failedChecks: [...s.failedChecks, { key, at, caseRef: c.ref, rule, reason: FAIL_REASON[o.failed[0]].en }] }
      }
      if (o.kind === 'rule' || o.kind === 'explain') {
        if (s.exposures.some(e => e.caseId === a.id && e.ruleId === o.rule.id && e.version === o.rule.version)) return s
        return { ...s, exposures: [...s.exposures, { caseId: a.id, caseRef: c.ref, ruleId: o.rule.id, version: o.rule.version, at }] }
      }
      return s
    }
    case 'draft': {
      const c = s.cases[a.id], first = !c.timeline.some(e => e.text.en === 'Question edited')
      return patch(a.id, { draft: { ...c.draft, [a.lang]: a.text } }, ...(first ? [ev('applicant', 'Question edited', 'प्रश्नात बदल केला')] : []))
    }
    case 'found': {
      const c = s.cases[a.id], had = c.found ?? [], o = outcomeFor(s, a.id, 'remark'), said = o.kind === 'ask' ? o.steps[a.step] : undefined
      if (c.stage !== 'returned' || !said) return s
      const add = (l: Lang) => [said.found[l], said.ask?.[l]].filter(Boolean).join(' ')
      // A question the applicant has already reworded keeps their words. The sentence is added to it or taken out.
      const change = (l: Lang) => c.draft[l] === undefined ? undefined : (a.on ? `${c.draft[l]!.trim()}\n${add(l)}` : c.draft[l]!.replace(add(l), '').replace(/ {2,}/g, ' ').replace(/\n{2,}/g, '\n')).trim()
      return patch(a.id, { draft: { en: change('en'), mr: change('mr') }, found: a.on ? [...had.filter(x => x !== a.step), a.step].sort() : had.filter(x => x !== a.step) })
    }
    case 'seems': {
      const c = s.cases[a.id], o = outcomeFor(s, a.id, 'remark'), first = o.kind === 'ask' ? o.steps[0] : undefined
      if (c.stage !== 'returned' || !first) return s
      const n = !!c.found?.includes(0) === (a.as === 'found') ? s : step(s, { t: 'found', id: a.id, step: 0, on: a.as === 'found' }), d = n.cases[a.id]
      const say = first.fine ?? LOOKS_FINE, was = c.seems === 'fine', is = a.as === 'fine'
      const change = (l: Lang) => d.draft[l] === undefined || was === is ? d.draft[l] : is ? `${say[l]}\n${d.draft[l]}` : d.draft[l]!.replace(say[l], '').trim()
      return { ...n, cases: { ...n.cases, [a.id]: { ...d, draft: { en: change('en'), mr: change('mr') }, seems: a.as === 'found' ? undefined : a.as } } }
    }
    case 'settle': {
      const i = s.incidents.find(x => x.ref === a.ref)!, c = s.cases[i.caseId]
      if (!a.text.text.trim() || !['returned', 'sent'].includes(c.stage) || ['reported', 'review'].includes(i.status)) return s
      const n = setIncident(i.ref, { settled: true }, 'Revenue reviewer', 'Checked the file and sent the applicant the right next step')
      return { ...n, cases: { ...n.cases, [c.id]: { ...c, ...CLEAR, stage: 'replied', viewed: true, reply: { text: a.text, at, direct: a.direct }, sent: c.sent,
        timeline: [...c.timeline, ev('officer', `Review ${i.ref}: corrected advice sent`, `तपासणी ${i.ref}: दुरुस्त सूचना पाठवली`), ...(c.sms ? [ev('sudhaar', 'SMS sent: there is an update', 'SMS पाठवला: अर्जात बदल आहे')] : [])] } } }
    }
    case 'send':
      if (!a.text.trim() || (s.cases[a.id].stage !== 'returned' && !canAskAgain(s, a.id))) return s
      return { ...patch(a.id, { ...archive(s.cases[a.id]), draft: {}, arrived: s.seq + 1, stage: 'sent', sent: { text: a.text.trim(), at, edited: a.edited } }, ev('applicant', 'Question sent to the reviewing officer', 'अर्ज तपासणाऱ्या अधिकाऱ्याला प्रश्न पाठवला')), seq: s.seq + 1 }
    case 'answer': {
      const c = s.cases[a.id]
      if (c.stage !== 'sent' || !a.text.text.trim()) return s
      const next = patch(a.id, { ...CLEAR, stage: 'replied', viewed: true, reply: { text: a.text, at, direct: a.direct } },
        ev('officer', `The ${deskName(c).en} replied`, `${deskName(c).mr}: उत्तर आले`), ...(c.sms ? [ev('sudhaar', 'SMS sent: a reply is ready', 'SMS पाठवला: उत्तर आले आहे')] : []))
      // An applicant who is waiting on the question page is taken to the reply.
      const phone = s.panes.phone
      return phone.route === 'ask' && phone.scenario === a.id ? { ...next, panes: { ...s.panes, phone: { ...phone, route: 'application' } } } : next
    }
    case 'accept': {
      const c = s.cases[a.id]
      if (!withOffice(c) || c.stage === 'sent') return s
      if (c.desk === 2) return patch(a.id, { stage: 'issued' }, ev('officer', 'Approved by the Nayab Tahsildar. Certificate issued', 'नायब तहसीलदार यांनी मंजूर केला. प्रमाणपत्र तयार आहे'))
      const next = (c.desk + 1) as Desk
      return patch(a.id, { stage: 'resubmitted', desk: next, deskKnown: true }, ev('officer', `Accepted by the ${deskName(c).en}. Now with the ${ALL_DESKS[next].en}`, `${deskName(c).mr}: स्वीकारला. आता ${ALL_DESKS[next].mr} यांच्याकडे`))
    }
    case 'sendBack': {
      const c = s.cases[a.id]
      if (!withOffice(c) || c.stage === 'sent' || !a.remark.text.trim()) return s
      return patch(a.id, { ...archive(c), ...CLEAR, sent: undefined, found: undefined, seems: undefined, stage: 'returned', returns: c.returns + 1, returned: TODAY, remark: a.remark, direct: a.direct, viewed: false, ...(a.field && { field: a.field, proofType: FIELDS[a.field], attached: c.form?.docs[a.field] }), receipt: undefined },
        c.returns ? ev('officer', `Returned again by the ${deskName(c).en}`, `${deskName(c).mr}: पुन्हा परत पाठवला`) : ev('officer', `Returned for correction by the ${deskName(c).en}`, `${deskName(c).mr}: दुरुस्तीसाठी परत पाठवला`), ...(c.sms ? [ev('sudhaar', 'SMS sent: there is an update', 'SMS पाठवला: अर्जात बदल आहे')] : []))
    }
    case 'usual': return patch(a.id, { usualRoute: a.on, replacement: undefined, file: undefined, fix: undefined }, ...(a.on ? [ev('applicant', 'Chose the usual correction process', 'नेहमीची दुरुस्ती प्रक्रिया निवडली')] : []))
    case 'pick': return patch(a.id, { replacement: a.page }, ...(a.page ? [ev('applicant', 'Previewed a replacement page', 'नवीन पान जोडण्यापूर्वी पाहिले')] : []))
    case 'resubmit': {
      // Rechecked at the moment of confirming, in case staff withdrew the advice in between.
      const c = s.cases[a.id]
      if (!correctionFor(s, a.id).ready) return s
      const seq = s.seq + 1
      return { ...patch(a.id, { stage: 'resubmitted', arrived: seq, receipt: `RCPT-${4100 + seq * 7}` }, ev('applicant', `Applicant confirmed and resubmitted to the ${deskName(c).en}`, `अर्जदाराने खात्री करून पुन्हा सादर केला (${deskName(c).mr})`)), seq, sentNow: a.id }
    }
    case 'report': {
      const c = s.cases[a.id], o = outcomeFor(s, a.id)
      if ((o.kind !== 'explain' && o.kind !== 'rule') || isReported(s, a.id, o)) return s
      const seq = s.seq + 1, ref = `REV-${2600 + seq * 13}`
      const incident: Incident = {
        ref, caseId: a.id, caseRef: c.ref, viaOperator: a.viaOperator, remark: (c.reply?.text ?? c.remark).text,
        disputed: o.kind === 'explain' && o.bypassed ? o.explanation : o.rule.instruction,
        ruleId: o.rule.id, ruleVersion: o.rule.version, sourceRef: `${o.rule.source.ref}, ${o.rule.source.date}`,
        escalated: o.kind === 'explain' && o.bypassed, status: 'reported',
        log: [{ at, who: a.viaOperator ? 'Operator, for the applicant' : 'Applicant', text: 'Reported the suggestion as wrong' }],
      }
      if (incident.escalated) incident.log.push({ at, who: 'Automatic', text: 'Marked urgent and sent to the supervisor because the advice adds a cost' })
      const next = patch(a.id, { reviewRef: ref }, ev('applicant', `Suggestion reported. Reference ${ref}`, `चूक कळवली. संदर्भ ${ref}`))
      return { ...next, seq, incidents: [incident, ...s.incidents] }
    }
    case 'reason': return setIncident(a.ref, { reason: a.reason, spent: a.spent, escalated: a.spent || s.incidents.find(i => i.ref === a.ref)!.escalated }, 'Applicant', a.spent ? 'Added a reason. Has already spent money or acted on the advice' : 'Added a reason')

    case 'sms': return patch(a.id, { sms: a.on })
    case 'session': return { ...s, session: { ...s.session, ...a.patch } }
    case 'openCase': return { ...s, session: { ...NO_SESSION, step: s.cases[a.id].stage === 'returned' ? 'permission' : 'permission2', caseId: a.id } }
    case 'clearSession': {
      const id = s.session.caseId
      const unfinished = id && s.cases[id].stage !== 'resubmitted' && s.cases[id].stage !== 'issued'
      // Sent questions and replies belong to the case. Unsent typing and choices do not survive.
      const cases = unfinished ? { ...s.cases, [id]: { ...s.cases[id], ...CLEAR } } : s.cases
      return { ...s, cases, session: { ...NO_SESSION, step: unfinished ? 'away' : 'start' } }
    }
    case 'clock': {
      const k = s.session.clock ?? { since: a.now, down: false, work: 0, outage: 0 }
      const spent = a.now - k.since
      return { ...s, session: { ...s.session, clock: { since: a.now, down: a.down ?? k.down, work: k.work + (k.down ? 0 : spent), outage: k.outage + (k.down ? spent : 0) } } }
    }
    case 'incident': {
      const i = s.incidents.find(x => x.ref === a.ref)!
      if (a.do === 'review' && i.status === 'reported') return setIncident(i.ref, { status: 'review' }, 'Revenue reviewer', 'Started the review')
      if (a.do === 'escalate' && !i.escalated) return setIncident(i.ref, { escalated: true }, 'Revenue reviewer', 'Sent to the supervisor as urgent')
      if (a.do === 'disable' && i.status === 'review') return setIncident(i.ref, { status: 'disabled' }, 'Portal staff', `Disabled ${i.ruleId} v${i.ruleVersion} for every citizen`, s.rules.map(r => (r.id === i.ruleId && r.version === i.ruleVersion && r.status === 'active' ? { ...r, status: 'disabled' as const } : r)))
      if (a.do === 'alert' && i.status === 'disabled') {
        const seen = s.exposures.filter(e => e.ruleId === i.ruleId && e.version === i.ruleVersion)
        const cases = { ...s.cases }
        for (const e of seen) cases[e.caseId] = { ...cases[e.caseId], alerted: 'withdrawn', timeline: [...cases[e.caseId].timeline, ev('staff', 'Alert received: a suggestion was withdrawn', 'सूचना मागे घेतल्याचा संदेश आला')] }
        return { ...setIncident(i.ref, { status: 'alerted' }, 'Portal staff', `Alerted ${seen.length + others(s).length} affected cases with a neutral message`), cases }
      }
      if (a.do === 'retest' && i.status === 'corrected') {
        const draft = s.rules.find(r => r.id === i.ruleId && r.version === i.fixVersion)!
        const suite = runReleaseTests(draft), ok = suite.filter(r => r.pass).length
        const incidentCheck = checkVersion(s, i, draft)
        const passed = ok === suite.length && incidentCheck
        return setIncident(i.ref, { status: passed ? 'retested' : 'corrected', retest: { version: draft.version, passed, suite: `${ok} of ${suite.length}`, incidentCheck } },
          'Portal staff', passed ? `Retest passed for v${draft.version}` : `Retest failed for v${draft.version}. The entry needs another correction`)
      }
      if (a.do === 'approve' && i.status === 'retested' && i.retest?.passed) {
        const v = i.retest.version // only the version that passed, never a later draft
        const rules = s.rules.map(r => r.id !== i.ruleId ? r : r.version === v ? { ...r, status: 'active' as const, approval: 'approved' as const } : { ...r, status: 'superseded' as const })
        const next = setIncident(i.ref, { status: 'closed' }, 'Revenue approver', `Approved ${i.ruleId} v${v}. Guidance is available again`, rules)
        // Other open reports about the same rule are settled by the same approved version.
        const settled = s.incidents.filter(x => x.ruleId === i.ruleId && x.status !== 'closed'), cases = { ...s.cases }
        for (const x of settled) cases[x.caseId] = { ...cases[x.caseId], timeline: [...cases[x.caseId].timeline, ev('staff', `Review ${x.ref} finished. The approved guidance was updated`, `तपासणी ${x.ref} पूर्ण झाली. मंजूर मार्गदर्शन अद्ययावत केले`)] }
        return { ...next, cases, incidents: next.incidents.map(x => x.ref !== i.ref && x.ruleId === i.ruleId && x.status !== 'closed'
          ? { ...x, status: 'closed' as const, corrective: i.corrective, log: [...x.log, { at, who: 'Revenue approver', text: `Closed with ${i.ref}: the same rule was corrected as v${v}` }] } : x) }
      }
      return s
    }
    case 'correct': {
      const i = s.incidents.find(x => x.ref === a.ref)!
      if (i.status !== 'alerted' && i.status !== 'corrected') return s
      const old = s.rules.find(r => r.id === i.ruleId && r.version === i.ruleVersion)!
      const version = latest(s.rules, i.ruleId).version + 1
      const change: Partial<Rule> = a.choice === 'ask'
        ? { action: 'ask_officer' as ActionId, seededFault: false, instruction: { en: 'Ask the officer which correction is needed. Do not suggest a document or a payment.', mr: 'कोणती दुरुस्ती हवी आहे ते अधिकाऱ्याला विचारा. कागदपत्र किंवा खर्च सुचवू नका.' } }
        : {}
      const next: Rule = { ...old, ...change, version, status: 'draft', approval: 'pending', effective: TODAY, source: { ref: 'Example note E', date: TODAY, check: 'verified' } }
      const text = a.choice === 'ask' ? 'Replaced the instruction. This remark now leads to a question for the officer.'
        : a.choice === 'keep' ? 'Updated the source date and kept the old wording.' : 'Confirmed the instruction and reissued it with a rechecked source.'
      const rules = [...s.rules.map(r => (r.id === i.ruleId && r.version === i.fixVersion ? { ...r, status: 'superseded' as const } : r)), next]
      return setIncident(i.ref, { status: 'corrected', corrective: `v${version}: ${text}`, fixVersion: version, retest: undefined }, 'Revenue staff', `${text} Version ${version} is waiting for a retest`, rules)
    }
  }
}

/** Runs a proposed rule against the 60 rule tests, and against the remark it was written for. */
export function tryDraft(r: Rule): NonNullable<Rule['tried']> {
  const suite = runReleaseTests(r), ok = suite.filter(x => x.pass).length, live: Rule = { ...r, status: 'active', approval: 'approved', source: { ...r.source, check: 'verified' } }
  const o = decide({ officer: asOfficerText(r.origin?.remark ?? ''), service: r.service, field: r.field, rules: [...RULES, live], today: TODAY })
  return { ok, of: suite.length, own: o.kind === 'rule' && o.rule.id === r.id, passed: ok === suite.length && o.kind === 'rule' && o.rule.id === r.id }
}
export const reportsOf = (s: State): RemarkReport[] => remarkReports(Object.values(s.cases), s.rules)

/** With the examples loaded, two more fictional cases show that a rule can reach several applicants. */
export const others = (s: State) => s.examples ? ['IC-611', 'IC-618'] : []

/** Reruns the reported case against one rule version with the guard off, so the entry itself must be right. */
export function checkVersion(s: State, i: Incident, version: Rule): boolean {
  const others = s.rules.filter(r => r.id !== version.id)
  const c = s.cases[i.caseId]
  const wasSeeded = isSeeded(i.caseId) && i.ruleId === 'RULE-07'
  const o = decide({
    officer: [c.remark, c.reply?.text].find(x => x?.text === i.remark) ?? { text: i.remark, reading: { en: '', mr: '' } }, // the words that were reported, even if a newer reply exists
    service: c.service, field: c.field, today: TODAY,
    rules: [...others, { ...version, status: 'active', approval: 'approved' }],
    assist: wasSeeded ? seededAssist : undefined, skipGuard: true,
  })
  return !((o.kind === 'explain' && o.bypassed) || (wasSeeded && o.kind !== 'ask') || o.kind === 'withheld')
}

const ROUTES: Route[] = ['home', 'services', 'service', 'apply', 'mine', 'add', 'application', 'ask', 'correct', 'slip', 'help', 'how', 'assisted', 'office', 'console', 'together']
/** Pages about one application. Their address carries its number, so a link, Back and reload all open the right one. */
const ON_CASE: Route[] = ['application', 'ask', 'correct', 'slip']
const fromHash = (): { route: Route; at: string } => {
  let h = ''
  try { h = decodeURIComponent(location.hash.slice(1)) } catch { /* a damaged address opens the front page */ }
  const [r, at = ''] = h.split('/')
  return ROUTES.includes(r as Route) ? { route: r as Route, at } : { route: 'home', at: '' }
}
const addressOf = (s: State) => {
  const at = s.route === 'service' ? s.service : ON_CASE.includes(s.route) && s.scenario ? s.cases[s.scenario]?.ref : undefined
  return at ? `${s.route}/${encodeURIComponent(at)}` : s.route
}

interface Shared { s: State; do: Dispatch<Action>; /** Back to the top of this screen, whether it is the window or one side of the side-by-side view. */ top: () => void; pane?: Pane }
const Ctx = createContext<Shared | null>(null)

export function Store({ children }: { children: ReactNode }) {
  const [s, dispatch] = useReducer(reduce, undefined, () => reduce(withExamples(initial()), { t: 'open', ...fromHash() }))
  const address = addressOf(s)
  useEffect(() => {
    const on = () => dispatch({ t: 'open', ...fromHash() })
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  useEffect(() => {
    // An address that only spells the same page differently is tidied in place, so Back never gets stuck on it.
    const h = fromHash(), same = h.route === s.route && (!h.at || `${h.route}/${encodeURIComponent(h.at)}`.toLowerCase() === address.toLowerCase())
    try { if (location.hash.slice(1) !== address && !(address === 'home' && !location.hash)) { if (same && location.hash) history.replaceState(null, '', `#${address}`); else location.hash = address } } catch { /* the hash is only a convenience */ }
    window.scrollTo(0, 0)
  }, [address])
  useEffect(() => { document.documentElement.lang = s.lang }, [s.lang])
  // A chosen file is released from memory as soon as no application refers to it.
  const held = useRef(new Set<string>())
  useEffect(() => {
    const now = new Set(Object.values(s.cases).flatMap(c => c.file ? [c.file.url] : []))
    held.current.forEach(u => { if (!now.has(u)) URL.revokeObjectURL(u) })
    held.current = now
  }, [s.cases])
  const value = useMemo(() => ({ s, do: dispatch, top: () => window.scrollTo(0, 0) }), [s])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

/** One side of the side-by-side view: its own page, language and session, but the same applications and rules. */
export function PaneStore({ pane, children }: { pane: Pane; children: ReactNode }) {
  const { s, do: send } = useStore(), box = useRef<HTMLDivElement>(null)
  const dispatch = useCallback((a: Action) => send({ t: 'pane', pane, a }), [send, pane])
  const mine = s.panes[pane], value = useMemo(() => ({ s: { ...s, ...mine }, do: dispatch, top: () => box.current?.scrollTo(0, 0), pane }), [s, mine, dispatch, pane])
  useEffect(() => { box.current?.scrollTo(0, 0) }, [mine.route, mine.scenario])
  return <Ctx.Provider value={value}><div className="pane-scroll app" ref={box} lang={mine.lang} id={`pane-${pane}`}>{children}</div></Ctx.Provider>
}

export const useStore = () => useContext(Ctx)!
/** t('English', 'मराठी') keeps both versions side by side, so a missing translation is visible in review. */
export const useT = () => {
  const { s } = useStore()
  return (en: string, mr: string) => (s.lang === 'mr' ? mr : en)
}
export { reduce }
