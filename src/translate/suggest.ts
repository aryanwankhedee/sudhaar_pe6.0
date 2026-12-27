import type { Lang } from '../engine/types'
import { langOf, read } from '.'
import { REMARKS } from './pairs'

/** Papers officers name most, and what they say about them. Marathi comes from the same word list as the translations. */
const PAPERS = ['Income proof', 'Income certificate', 'Ration card', 'Address proof', 'Aadhaar card', '7/12 extract', 'Salary slip', 'Self-declaration', 'Talathi report', 'Electricity bill', 'Bank passbook', 'Photo', 'Document', 'Certificate']
const FAULTS = ['is not clear.', 'is not attached.', 'is not accepted.', 'is not signed.', 'is cut off.', 'has expired.', 'is incomplete.', 'does not match.']
const SKIP = /^[A-Z ]+$|uploded|vailed|loding|orginal|tranlated|^C0|HoD|2023|^Rejected|^Not approved|view\.$/

let lists: Record<Lang, string[]> | undefined
function all(): Record<Lang, string[]> {
  if (lists) return lists
  const made = PAPERS.flatMap(p => FAULTS.map(f => `${p} ${f}`)), known = REMARKS.filter(r => !SKIP.test(r.en))
  const tidy = (xs: string[]) => [...new Set(xs.map(x => x.charAt(0).toUpperCase() + x.slice(1)).map(x => /[.?!]$/.test(x) ? x : x + '.'))]
  lists = { en: tidy([...known.map(r => r.en), ...made]), mr: tidy([...known.map(r => r.mr), ...made.map(m => read(m, 'mr')).filter(r => r.how === 'written' || r.how === 'words').map(r => r.text)]) }
  return lists
}

/** The rest of a remark that starts the way this one does, or nothing. Only the sentence being typed is completed. */
export function completion(text: string): string {
  const now = text.split(/(?<=[.?!।])\s+/).pop()!.trimStart()
  if (now.length < 2 || /\s\s$/.test(now)) return ''
  const typed = now.toLowerCase(), hit = all()[langOf(now)].find(x => x.length > now.length + 1 && x.toLowerCase().startsWith(typed))
  const rest = hit?.slice(now.length) ?? ''
  // A Marathi letter is never split from the sign that belongs to it.
  return /^\p{M}/u.test(rest) || now.endsWith('\u094D') ? '' : rest
}
