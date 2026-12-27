import type { Field, L } from '../engine/types'
import { ASK_IDS, ASKS, FITS, PAPERS, SENT, type AskId, type Details, type Paper } from './asks.ts'
import { BIAS, SCALE, WEIGHTS } from './ask-weights.ts'
import { features, SIZE } from './features.ts'
import { LOOKS_FINE, PROBLEMS, type ProblemId, type Step } from './problems.ts'
import { readRemark } from './read.ts'

/**
 * The question writer. A second small model, trained with the remark reader, picks which details the remark leaves
 * open. Each detail has a sentence written in advance, with places for the paper, year, person or part of the page
 * that the officer named. validate.ts then checks the whole draft before anyone sees it.
 */
const bytes = atob(WEIGHTS), m = ASK_IDS.length
const weight = (k: number, c: number) => { const b = bytes.charCodeAt(k * m + c); return (b > 127 ? b - 256 : b) * SCALE }

/** How likely it is that each detail is left open, from 0 to 1. */
export function openDetails(text: string, field: Field): Record<AskId, number> {
  const z = [...BIAS]
  for (const [k, v] of features(text, [`f:${field}`])) if (k < SIZE) for (let c = 0; c < m; c++) z[c] += weight(k, c) * v
  return Object.fromEntries(ASK_IDS.map((id, c) => [id, 1 / (1 + Math.exp(-z[c]))])) as Record<AskId, number>
}
/** A detail is asked about from here up. */
export const ASK = 0.4

export interface Line { ask?: AskId; p?: number; q: L }
export interface Question { problem: ProblemId; problems: ProblemId[]; sure: number; missing?: L; lines: Line[]; steps: Step[]; /** Each part of the remark, with what it was read as. */ parts: { problem: ProblemId; sure: number; asks: { ask: AskId; p: number }[] }[] }

const has = (t: string, words: string[]) => words.some(w => new RegExp(`(^|[^\\p{L}\\p{M}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}($|[^\\p{L}\\p{M}\\p{N}])`, 'u').test(t))
/** Marathi words take endings, so only the start has to match. */
const starts = (t: string, words: string[]) => words.some(w => new RegExp(`(^|[^\\p{L}\\p{M}\\p{N}])${w}`, 'u').test(t))

const PEOPLE: { words: string[]; en: string; mr: string; ob: string; signs?: true }[] = [
  { words: ['talathi', 'तलाठ', 'तलाठी'], en: 'Talathi', mr: 'तलाठी', ob: 'तलाठ्यां', signs: true },
  { words: ['tahsildar', 'tehsildar', 'तहसीलदार'], en: 'Tahsildar', mr: 'तहसीलदार', ob: 'तहसीलदारां', signs: true },
  { words: ['employer', 'मालका'], en: 'employer', mr: 'मालक', ob: 'मालकां', signs: true },
  { words: ['father', 'वडिल'], en: 'father', mr: 'वडील', ob: 'वडिलां' }, { words: ['mother', 'आई'], en: 'mother', mr: 'आई', ob: 'आई' },
  { words: ['husband', 'पती'], en: 'husband', mr: 'पती', ob: 'पतीं' }, { words: ['parent', 'पालक'], en: 'parent', mr: 'पालक', ob: 'पालकां' }, { words: ['guardian'], en: 'guardian', mr: 'पालक', ob: 'पालकां' },
]
/** Every paper the officer named, for the check that a draft names no other. */
export const papersIn = (text: string) => { const t = text.normalize('NFC').toLowerCase(); return PAPERS.filter(p => has(t, p.words)) }

export function detailsOf(text: string, field: Field, all = text): Details {
  const t = text.normalize('NFC').toLowerCase(), here = papersIn(text), names = here.length ? here : papersIn(all).slice(0, 1)
  const named = field === 'form_entry' ? names.filter(p => p.words[0] !== 'declaration') : names
  return {
    p: named[0] ?? SENT[field], named, field, year: /(20\d\d\s?[-–/]\s?(?:20)?\d\d|\b20\d\d\b)(?!\d)/.exec(t)?.[1].replace(/\s/g, ''), ...(/(last|past|previous|\d) ?(\w+ )?months|महिन्यां/.test(t) && { months: true as const }),
    who: PEOPLE.find(p => starts(t, p.words)), sign: starts(t, ['sign', 'सही', 'स्वाक्षरी']), stamp: starts(t, ['stamp', 'seal', 'शिक्का', 'शिक्के']), surname: starts(t, ['surname', 'last name', 'आडनाव']),
    originals: starts(t, ['original', 'मूळ']), back: starts(t, ['back side', 'both side', 'front side', 'one side', 'second side', 'मागील बाजू', 'दोन्ही बाजू', 'एक बाजू']), marathi: starts(t, ['marathi', 'मराठी']), talathi: starts(t, ['talathi', 'तलाठ']),
  }
}

/** Leaves out what the officer has already said, or what makes no sense for this paper. */
function pointless(a: AskId, d: Details): boolean {
  const paper: Paper = d.p
  return (a === 'period' && (!paper.dated || d.named.length > 1)) || (a === 'which_date' && !!d.year) || (a === 'opened' && d.named.length > 1) || (a === 'part' && d.back) || (a === 'who_signs' && d.stamp) || (a === 'stamp' && !d.stamp) || (a === 'accepted' && d.named.length > 1)
    || (a === 'entry' && d.field !== 'form_entry') || (a === 'declaration' && d.field !== 'self_declaration') || (a === 'copy_or_other' && d.field === 'form_entry')
}
/** The details worth asking about, best first. */
function openIn(text: string, field: Field, problem: ProblemId, all = text): { asks: { ask: AskId; p: number }[]; d: Details } {
  const p = openDetails(text, field), d = detailsOf(text, field, all), fit = FITS[problem].filter(a => !pointless(a, d)).map(ask => ({ ask, p: p[ask] }))
  // A useful detail gives way only when the model is clearly surer of another.
  const top = Math.max(...fit.map(x => x.p)), over = fit.filter(x => x.p >= ASK && x.p >= top - 0.25), usual: AskId = field === 'form_entry' ? 'entry' : field === 'self_declaration' ? 'declaration' : 'copy_or_other'
  return { d, asks: over.length ? over : problem === 'vague' ? [{ ask: usual, p: p[usual] }] : [...fit].sort((a, b) => b.p - a.p).slice(0, 1) }
}
/** One short question for each problem. More than that is hard to read and hard to answer. */
const lineFor = ({ asks: [first], d }: ReturnType<typeof openIn>): Line => ({ ...first, q: ASKS[first.ask].say(d) })

const CUT = /[.;,!?।\n]+\s*|\s+(?:and also|and|also|&|आणि|व|तसेच)\s+/iu
/** A remark can hold several problems. Each part that is clearly about something else gets its own question. */
function parts(remark: string): { text: string; problem: ProblemId; sure: number }[] {
  const out: { text: string; problem: ProblemId; sure: number }[] = []
  for (const text of remark.split(CUT).map(x => x.trim()).filter(x => x.replace(/\[removed\]/g, '').trim().length > 2)) {
    const r = readRemark(text)
    if (r.problem !== 'vague' && r.sure >= 0.6 && !out.some(x => x.problem === r.problem)) out.push({ text, problem: r.problem, sure: r.sure })
  }
  return out.slice(0, 3)
}

const list = (xs: string[], and: string) => xs.length < 2 ? xs[0] : `${xs.slice(0, -1).join(', ')} ${and} ${xs[xs.length - 1]}`

export function compose(remark: string, field: Field): Question {
  const each = parts(remark)
  if (each.length > 1) {
    const open = each.map(x => openIn(x.text, field, x.problem, remark)), lines = open.map(lineFor), abouts = each.map(x => PROBLEMS[x.problem].about)
    return {
      problem: each[0].problem, problems: each.map(x => x.problem), parts: each.map((x, i) => ({ ...x, asks: open[i].asks })), sure: Math.min(...each.map(x => x.sure)), lines: remember(lines), steps: each.flatMap(x => PROBLEMS[x.problem].steps.slice(0, 2)).filter((x, i, a) => a.indexOf(x) === i),
      missing: { en: `The remark is about ${list(abouts.map(a => a.en), 'and')}. It does not say what to do about each.`, mr: `हा शेरा ${list(abouts.map(a => a.mr), 'आणि')} आहे. प्रत्येक बाबतीत काय करायचे ते सांगितलेले नाही.` },
    }
  }
  const { problem, sure } = readRemark(remark), p = PROBLEMS[problem], open = openIn(remark, field, problem), { d } = open, lines = [lineFor(open)]
  const paper = d.p.named && !p.first && problem === 'missing' ? { en: `The officer names a document: ${d.p.en}. The remark does not say whether to add it or to use it in place of what is attached.`, mr: `अधिकाऱ्याने एका कागदपत्राचे नाव दिले आहे: ${d.p.mr}. ते आणखी जोडायचे की आताच्या कागदपत्राऐवजी द्यायचे हे सांगितलेले नाही.` } : undefined
  return { problem, problems: [problem], parts: [{ problem, sure, asks: open.asks }], sure, lines: remember(lines), steps: p.steps, ...(problem !== 'vague' && { missing: paper ?? p.missing }) }
}

/**
 * The question as it stands after the applicant has looked at their own papers. What they found is stated first, and
 * the question that follows from it replaces the general one. Problems it does not touch keep their own question.
 */
export function withFindings(lines: Line[], steps: Step[], found: number[] = [], fine = false): { lines: Line[]; draft: L } {
  const seen = found.map(i => steps[i]).filter(x => !!x), settled = new Set(seen.flatMap(x => x.settles ?? []))
  const said: Line[] = seen.map(x => ({ q: x.ask ? { en: `${x.found.en} ${x.ask.en}`, mr: `${x.found.mr} ${x.ask.mr}` } : x.found }))
  if (fine && steps[0]) said.push({ q: steps[0].fine ?? LOOKS_FINE })
  const left = seen.length && lines.length < 2 ? [] : lines.filter(x => !x.ask || !settled.has(x.ask)), out = remember([...said, ...left])
  return { lines: out, draft: { en: out.map(x => x.q.en).join('\n'), mr: out.map(x => x.q.mr).join('\n') } }
}

/** Every sentence written here exists in both languages, so an officer can read it in either. */
export const WRITTEN = new Map<string, L>()
function remember(lines: Line[]): Line[] { for (const { q } of lines) { WRITTEN.set(q.en, q); WRITTEN.set(q.mr, q) } return lines }
