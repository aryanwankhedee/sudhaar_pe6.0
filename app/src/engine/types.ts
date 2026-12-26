/** Text in both interface languages. */
export type L = { en: string; mr: string }
export type Lang = keyof L

export type Service = 'income_certificate' | 'residence_certificate'
export type Field = 'income_proof' | 'address_proof'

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

export type CaseId = 'unclear' | 'code' | 'clear' | 'expired' | 'seeded' | 'assist' | 'assistSeeded'
export type FailureType = 'expiry' | 'source' | 'service' | 'field' | 'status'

export interface OfficerText { text: string; reading: L; code?: string }

export interface TimelineEvent { at: string; text: L; by: 'officer' | 'applicant' | 'sudhaar' | 'staff' }

export interface Application {
  id: CaseId
  ref: string
  service: Service
  field: Field
  proofType: L
  returnedOn: string
  remark: OfficerText
  /** Fictional reply used when the demo control sends one. */
  scriptedReply: OfficerText
  stage: 'returned' | 'sent' | 'replied' | 'resubmitted'
  viewed: boolean
  draft: Partial<L>
  sent?: { text: string; at: string; edited: boolean }
  reply?: { text: OfficerText; at: string }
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
