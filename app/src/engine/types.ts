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
}

export interface AssistInput { remark: string; field: Field; rules: Rule[] }
/** Swap point: a governed model service can replace the simulation behind this interface. */
export interface AssistLayer { interpret(input: AssistInput): AssistResult }

export interface ValidationResult { ok: boolean; checks: Check[]; failed: CheckId[] }

export type Outcome =
  | { kind: 'rule'; aiUsed: false; rule: Rule; checks: Check[] }
  | { kind: 'explain'; aiUsed: true; rule: Rule; checks: Check[]; quotes: string[]; explanation: L; bypassed: boolean }
  | { kind: 'ask'; aiUsed: boolean; missing: L; draft: L }
  | { kind: 'withheld'; aiUsed: boolean; rule?: Rule; checks: Check[]; failed: CheckId[] }

export type CaseId = string
export type FailureType = 'expiry' | 'source' | 'service' | 'field' | 'status'

/** The desks an application passes, in order. Any of them can return it with a remark. */
export type Desk = 0 | 1 | 2

/** An answer the officer picked from the reply form, so the applicant's next step needs no interpretation. */
export interface Direct { kind: 'document' | 'entry' | 'visit' | 'wait'; detail: L }

/** Kept on this device only. The url is a local object URL and is never sent anywhere. */
export interface LocalFile { name: string; size: number; image: boolean; url: string }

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
  sent?: { text: string; at: string; edited: boolean }
  reply?: { text: OfficerText; at: string; direct?: Direct }
  /** Earlier questions and replies, kept when the applicant has to ask again. */
  earlier: { question: string; reply: OfficerText; at: string }[]
  /** SMS choice for this application. Undefined until the applicant is asked. */
  sms?: boolean
  replacement?: 'full' | 'other'
  usualRoute: boolean
  reviewRef?: string
  alerted?: 'withdrawn'
  receipt?: string
  timeline: TimelineEvent[]
}

export type IncidentStatus =
  | 'reported' | 'review' | 'disabled' | 'alerted' | 'corrected' | 'retested' | 'closed'

export interface Incident {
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
