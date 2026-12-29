import type { ActionId, Direct, Field, L, OfficerText } from './types'
import { clarity, isClear } from './clarity'
import { scopeOf } from '../reader/scope'

/** The lines an officer can pick instead of writing a remark. Each one leaves the applicant a single next step. */
export type Pick = 'readable' | 'full' | 'signed' | 'document' | 'entry' | 'visit' | 'wait'
export interface Reply { text: OfficerText; direct?: Direct }

const line = (l: L, mr: boolean): OfficerText => ({ text: mr ? l.mr : l.en, reading: l })
export function reply(pick: Pick, detail: L, mr = false): Reply {
  const { en, mr: m } = detail
  switch (pick) {
    case 'readable': return { text: line({ en: 'Upload a readable copy of the same document.', mr: 'त्याच कागदपत्राची वाचता येईल अशी स्पष्ट प्रत अपलोड करा.' }, mr) }
    case 'full': return { text: line({ en: 'Upload a copy that shows the full page of the same document.', mr: 'त्याच कागदपत्राचे पूर्ण पान दिसेल अशी प्रत अपलोड करा.' }, mr) }
    case 'signed': return { text: line({ en: 'Sign the self-declaration and upload it again.', mr: 'स्वघोषणापत्रावर सही करा आणि ते पुन्हा अपलोड करा.' }, mr), direct: { kind: 'document', detail: { en: 'Self-declaration, with your signature', mr: 'तुमची सही असलेले स्वघोषणापत्र' }, same: 'signed' } }
    case 'document': return { text: line({ en: `Attach this document: ${en}.`, mr: `हे कागदपत्र जोडा: ${m}.` }, mr), direct: { kind: 'document', detail } }
    case 'entry': return { text: line({ en: `Correct this entry in the form: ${en}.`, mr: `अर्जातील ही नोंद दुरुस्त करा: ${m}.` }, mr), direct: { kind: 'entry', detail } }
    case 'visit': return { text: line({ en: `Visit the tehsil office and bring: ${en}.`, mr: `तहसील कार्यालयात या आणि सोबत आणा: ${m}.` }, mr), direct: { kind: 'visit', detail } }
    case 'wait': return { text: line({ en: `You do not need to do anything. ${en}`, mr: `तुम्हाला काहीही करायचे नाही. ${m}` }, mr), direct: { kind: 'wait', detail } }
  }
}
export const picksFor = (f: Field): Pick[] => [
  ...(f === 'form_entry' ? [] : ['readable', 'full'] as Pick[]), ...(f === 'self_declaration' ? ['signed'] as Pick[] : []), 'document', 'entry', 'visit', 'wait']

/** The only answers that can ever become a rule: they mean the same for every applicant and name no document, cost or date. */
export const REUSABLE: { action: ActionId; title: string; answer: L; instruction: L }[] = [
  { action: 'replace_readable', title: 'Unreadable copy', answer: reply('readable', { en: '', mr: '' }).text.reading, instruction: { en: 'Upload a readable copy of the same document.', mr: 'त्याच कागदपत्राची वाचता येईल अशी प्रत अपलोड करा.' } },
  { action: 'replace_full_page', title: 'Page cut off', answer: reply('full', { en: '', mr: '' }).text.reading, instruction: { en: 'Upload a copy that shows the full page of the same document.', mr: 'त्याच कागदपत्राचे पूर्ण पान दिसेल अशी प्रत अपलोड करा.' } },
  { action: 'sign_again', title: 'Signature missing', answer: reply('signed', { en: '', mr: '' }).text.reading, instruction: { en: 'Sign the self-declaration and upload it again.', mr: 'स्वघोषणापत्रावर सही करा आणि ते पुन्हा अपलोड करा.' } },
]

const WAIT = /do(?:es)? not need to do anything|nothing to do|काहीही करायचे नाही|काहीही करू नका/iu
const VISIT = /\bvisit\b|\bbring\b|\bcome to\b|कार्यालयात\s+(?:या|येऊन)|सोबत\s+(?:आणा|घेऊन)/iu
const ENTRY = /in the form|\bentry\b|अर्जातील|नोंद/iu
const FILE = /upload|attach|\bsend\b|\bcopy\b|\bscan\b|अपलोड|जोडा|पाठवा|प्रत/iu
const SAME = /\bsame (?:document|page|proof|paper|file|certificate|bill|slip|declaration)\b|त्याच|तेच/iu
/**
 * An officer who writes which paper, what is wrong and what to do has already given the exact correction, even when no
 * approved instruction covers it. The applicant is shown those words and may act on them, so nobody has to ask twice.
 * Words that contradict themselves or are about another part of the application are never taken this way.
 */
export function fromWords(text: string, field: Field, said: L): Direct | undefined {
  if (!isClear(clarity(text)) || !['plain', 'part'].includes(scopeOf(text, field).kind)) return undefined
  const kind = WAIT.test(text) ? 'wait' : VISIT.test(text) ? 'visit' : field === 'form_entry' || (ENTRY.test(text) && !FILE.test(text)) ? 'entry' : 'document'
  return { kind, detail: said, own: true, ...(kind === 'document' && SAME.test(text) && { same: 'full' as const }) }
}
