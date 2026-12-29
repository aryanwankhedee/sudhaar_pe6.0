import type { Line } from '../reader/compose'
import type { ProblemId, Step } from '../reader/problems'

/** Text in both interface languages. */
export type L = { en: string; mr: string }
export type Lang = keyof L

export type Service = 'income_certificate' | 'residence_certificate'
/** The parts of an income certificate application a remark can be about. */
export type Field = 'income_proof' | 'identity_proof' | 'address_proof' | 'age_proof' | 'self_declaration' | 'form_entry'

/** Closed list of corrections. Neither layer can return an action outside it. */
export type ActionId =
  | 'replace_readable'
  | 'replace_full_page'
  | 'sign_again'
  | 'use_earlier_layout'
  | 'ask_officer'
  | 'buy_affidavit' // exists only because of the seeded faulty rule entry

export type RuleStatus = 'active' | 'disabled' | 'draft' | 'superseded'

export interface Rule {
  id: string
  version: number
  title: string
  service: Service
  field: Field
  /** Other parts of the same application the rule was approved for. */
  also?: Field[]
  code?: string
  /** The code's own label, so a remark that only repeats it is not treated as extra text. */
  codeLabel?: string
  action: ActionId
  /** The only text a citizen is ever told to act on. */
  instruction: L
  /** The officer's words must contain one of these before free text can use the rule. */
  evidence: string[]
  /** Whole remarks this rule was approved for, word for word. Matching one needs no AI, like a known code. */
  phrases?: string[]
  /** Set when the rule came out of repeated officer answers. */
  origin?: { remark: string; answer: string; same: number; of: number }
  tried?: { ok: number; of: number; own: boolean; passed: boolean }
  source: { ref: string; date: string; check: 'verified' | 'failed' }
  effective: string
  expiry: string | null
  approval: 'approved' | 'pending'
  status: RuleStatus
  seededFault?: boolean
}

export type CheckId =
  | 'match' | 'service' | 'field' | 'action' | 'approval' | 'status'
  | 'effective' | 'expiry' | 'source' | 'quote' | 'evidence' | 'guard' | 'answer'

export interface Check { id: CheckId; pass: boolean; bypassed?: boolean }

/** What Layer A returns. It proposes; it never says whether its own output is valid. */
export interface AssistResult {
  quotes: string[]
  action: ActionId | null
  explanation: L
  draftQuestion: L
  /** What the remark leaves open, when the reading found a topic but no correction. */
  missing?: L
  /** What the remark reader sorted the remark into, and how sure it was, from 0 to 1. */
  problem?: ProblemId
  sure?: number
  /** The question one sentence at a time, each with the detail it asks about. Together they are draftQuestion. */
  lines?: Line[]
  /** Every kind of problem found, when the remark holds more than one. */
  problems?: ProblemId[]
  steps?: Step[]
}

export interface AssistInput { remark: string; field: Field; rules: Rule[] }
/** Swap point: a larger or department-run model can replace the remark reader behind this interface. */
export interface AssistLayer { interpret(input: AssistInput): AssistResult }

export interface ValidationResult { ok: boolean; checks: Check[]; failed: CheckId[] }

export type Outcome =
  | { kind: 'rule'; aiUsed: false; rule: Rule; checks: Check[] }
  | { kind: 'explain'; aiUsed: true; rule: Rule; checks: Check[]; quotes: string[]; explanation: L; bypassed: boolean }
  | { kind: 'ask'; /** Its meaning was not certain, or it is about another part, so nothing is explained. */ unread?: true; aiUsed: boolean; missing: L; draft: L; lines: Line[]; steps: Step[]; problem: ProblemId; problems: ProblemId[]; sure: number }
  | { kind: 'withheld'; aiUsed: boolean; rule?: Rule; checks: Check[]; failed: CheckId[] }

export type CaseId = string
export type FailureType = 'expiry' | 'source' | 'service' | 'field' | 'status'

/** The desks an application passes, in order. Any of them can return it with a remark. */
export type Desk = 0 | 1 | 2

/** An answer the officer picked from the reply form, so the applicant's next step needs no interpretation. */
export interface Direct { kind: 'document' | 'entry' | 'visit' | 'wait'; detail: L; /** Set when the office asked for the same document again. A different one is then refused. */ same?: 'full' | 'readable' | 'signed'; /** The officer wrote it out in full. The detail is their own words, not the name of a paper or an entry. */ own?: true }

/** Kept on this device only. The url is a local object URL and is never sent anywhere. */
export interface LocalFile { name: string; size: number; image: boolean; url: string }

/** The income certificate form. Entries stay as typed, in either language. */
export interface Form { name: string; place: string; income: string; year: string; source: string; docs: Partial<Record<Field, string>> }

export interface OfficerText { text: string; reading: L; code?: string }

export interface TimelineEvent { at: string; text: L; by: 'officer' | 'applicant' | 'sudhaar' | 'staff' }

export interface Application {
  id: CaseId
  ref: string
  service: Service
  field: Field
  proofType: L
  remark: OfficerText
  /** Set when the office returned it by picking an exact correction. */
  direct?: Direct
  /** Set on the example applications only: fills in the officer's reply form. */
  scriptedReply?: OfficerText
  /** Where the applicant is being helped. */
  via: 'online' | 'kendra'
  desk: Desk
  /** False when the applicant is not sure which desk returned it. */
  deskKnown: boolean
  /** ISO dates the applicant may add. */
  applied?: string
  returned?: string
  needBy?: string
  needFor?: string
  /** What the applicant filled in, for applications made on the portal. */
  form?: Form
  /** What the applicant saw when they looked at their copy. Only the officer can say what is wrong. */
  seems?: 'fine' | 'unsure'
  /** What is attached now, in the applicant's words. */
  attached?: string
  file?: LocalFile
  /** A corrected form entry, in the applicant's words. */
  fix?: { entry: string; value: string }
  /** How many times the application has come back. */
  returns: number
  stage: 'returned' | 'sent' | 'replied' | 'resubmitted' | 'issued'
  viewed: boolean
  draft: Partial<L>
  /** Checks the applicant ticked on their own papers, by position in the list for that problem. */
  found?: number[]
  sent?: { text: string; at: string; edited: boolean }
  reply?: { text: OfficerText; at: string; direct?: Direct }
  /** Earlier questions and replies, kept when the applicant has to ask again. */
  earlier: { question: string; reply: OfficerText; direct?: Direct; at: string; remark: string }[]
  /** SMS choice for this application. Undefined until the applicant is asked. */
  sms?: boolean
  replacement?: 'full' | 'other'
  usualRoute: boolean
  reviewRef?: string
  alerted?: 'withdrawn'
  receipt?: string
  timeline: TimelineEvent[]
  /** Order of arrival at the office during this visit, so new work can be shown first. */
  arrived?: number
}

export type IncidentStatus =
  | 'reported' | 'review' | 'disabled' | 'alerted' | 'corrected' | 'retested' | 'closed'

export interface Incident {
  /** The reviewer has told the applicant what to do instead. */
  settled?: boolean
  ref: string
  caseId: CaseId
  caseRef: string
  viaOperator: boolean
  remark: string
  disputed: L
  ruleId: string
  ruleVersion: number
  sourceRef: string
  reason?: string
  spent?: boolean
  escalated: boolean
  status: IncidentStatus
  corrective?: string
  /** The draft version written for this report. Only this version can be retested and approved from it. */
  fixVersion?: number
  retest?: { version: number; passed: boolean; suite: string; incidentCheck: boolean }
  log: { at: string; who: string; text: string }[]
}
