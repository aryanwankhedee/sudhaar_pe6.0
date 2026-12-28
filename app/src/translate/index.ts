import type { L, Lang } from '../engine/types'
import { reply, type Pick } from '../engine/replies'
import { redact } from '../engine/assist'
import { PROBLEMS } from '../reader/problems'
import { WRITTEN } from '../reader/compose'
import { SURE, readRemark } from '../reader/read'
import { scopeOf } from '../reader/scope'
import { JOIN, SKIP, WORDS, type Word } from './words'
import { pairs } from './pairs'

/**
 * Puts the words on an application into the other language, on this device. Text that Sudhaar wrote, and remarks that
 * officers often use, have a translation written by hand. Anything else is put together from a word list, and says so.
 * When too few words are known, only the subject is given. It never fills a gap with a guess.
 */
export interface Reading { text: string; how: 'written' | 'words' | 'subject' | 'none' }

export const langOf = (s: string): Lang => /[\u0900-\u097F]/.test(s) ? 'mr' : 'en'
const DIGITS = '०१२३४५६७८९'
const bare = (s: string) => s.normalize('NFC').toLowerCase().replace(/[०-९]/g, d => String(DIGITS.indexOf(d))).replace(/[’'"“”‘]/g, '').replace(/[.,;:!?।()]+(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim()
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

type Table<T> = Record<Lang, Map<string, T>>
let written: Table<string> | undefined
function table(): Table<string> {
  if (written) return written
  written = { en: new Map(), mr: new Map() }
  for (const p of pairs()) if (p.en && p.mr) for (const from of ['en', 'mr'] as const) { const key = bare(p[from]); if (!written[from].has(key)) written[from].set(key, p[from === 'en' ? 'mr' : 'en']) }
  return written
}

/** A sentence the question writer made during this visit. It wrote both languages at once. */
const wrote = (s: string, to: Lang) => WRITTEN.get(s.trim())?.[to]

/** Lines picked from the office's reply form, with the officer's own detail left as a gap. */
const GAP = '\u0001'
const FORMS = (['document', 'entry', 'visit'] as Pick[]).map(p => reply(p, { en: GAP, mr: GAP }).text.reading)
const PLAIN = (['readable', 'full', 'signed'] as Pick[]).map(p => reply(p, { en: '', mr: '' }).text.reading)
const QUESTION: L[] = [
  { en: `Should I add ${GAP} to my application, or send it in place of the document I attached?`, mr: `${GAP} मी अर्जाला आणखी जोडू की आताच्या कागदपत्राऐवजी पाठवू?` },
]

const forms = (w: Word, lang: Lang) => w[lang].flatMap(f => f.split('/').length === 3 && !/\d/.test(f) ? f.split('/') : [f])
/** A word at the very end that could describe something is really the fault: “surname different”. */
const faults = (lang: Lang) => new Map(WORDS.filter(w => w.kind === 'p').flatMap(w => forms(w, lang).map(f => [bare(f), w] as const)))
let known: Table<Word> | undefined
function lexicon(): Table<Word> {
  if (known) return known
  known = { en: new Map(), mr: new Map() }
  for (const w of WORDS) for (const lang of ['en', 'mr'] as const) for (const f of forms(w, lang)) if (!known[lang].has(bare(f))) known[lang].set(bare(f), w)
  return known
}

/** One letter wrong, missing, extra or swapped. Only used for longer words, so that short ones never change meaning. */
const near = (a: string, b: string) => {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0; while (i < a.length && a[i] === b[i]) i++
  let j = 0; while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++
  const x = a.slice(i, a.length - j), y = b.slice(i, b.length - j)
  return x.length <= 1 && y.length <= 1 || (x.length === 2 && x[0] === y[1] && x[1] === y[0])
}

type Token = { w?: Word; raw: string; join?: true; near?: 'on' | 'in' | 'of' }
function tokens(s: string, from: Lang): Token[] {
  const words = bare(s).split(' ').filter(Boolean), dict = lexicon()[from], out: Token[] = [], raws = s.normalize('NFC').split(/\s+/).filter(Boolean)
  // “Correct the name” asks for something; “correct name” does not.
  if (from === 'en' && words[0] === 'correct' && words[1] === 'the') words[0] = 'rectify'
  const spelled = from === 'mr' ? words : words.map(w => w.length < 6 || dict.has(w) ? w : vocabulary().find(v => near(w, v)) ?? w)
  for (let i = 0; i < words.length;) {
    let n = Math.min(6, words.length - i), w: Word | undefined
    for (; n > 0; n--) { w = dict.get(spelled.slice(i, i + n).join(' ')); if (w) break }
    if (w) { out.push({ w, raw: spelled.slice(i, i + n).join(' ') }); i += n; continue }
    const word = spelled[i], j = JOIN.find(p => p[from === 'en' ? 0 : 1] === word)
    if (j) out.push({ raw: j[from === 'en' ? 1 : 0], join: true })
    else if (!SKIP[from].includes(word)) out.push({ raw: /^[\d./-]+$/.test(word) ? word : (raws[i] ?? word).replace(/[.,;:!?।]+$/, '') })
    i++
  }
  // “Surname different”, “name different in the certificate”: a describing word after its thing is what is wrong with it.
  out.forEach((t, i) => {
    if (t.w?.kind !== 'a' || out[i + 1]?.w?.kind === 'n' || (i < out.length - 1 && from === 'mr') || out.some(x => x.w?.kind === 'p')) return
    const f = faults(from).get(t.raw); if (f) t.w = f
  })
  // “Attach the proof new”: a describing word left behind its thing goes in front of it.
  for (let i = out.length - 1; i > 0; i--) if (out[i].w?.kind === 'a' && out[i - 1].w?.kind === 'n' && out[i + 1]?.w?.kind !== 'n') [out[i - 1], out[i]] = [out[i], out[i - 1]]
  return place(out, from)
}

const PLACE: Record<Lang, Record<string, 'on' | 'in' | 'of'>> = { en: { on: 'on', in: 'in', of: 'of' }, mr: { वरील: 'on', वर: 'on', मधील: 'in', मध्ये: 'in', चा: 'of', ची: 'of', चे: 'of', च्या: 'of' } }
/** “Date on the salary slip” is “salary slip-on date” in Marathi. This puts the two things in the other order. */
function place(ts: Token[], from: Lang): Token[] {
  const out = [...ts], noun = (t?: Token) => t?.w?.kind === 'n'
  for (let i = 1; i < out.length - 1; i++) {
    const at = out[i].w ? undefined : PLACE[from][out[i].raw.toLowerCase()]
    if (!at || !noun(out[i + 1])) continue
    let a = i - 1; if (from === 'en') while (a >= 0 && !noun(out[a])) a--
    if (a < 0 || !noun(out[a])) continue
    if (from === 'en') { while (out[a - 1]?.w?.kind === 'a') a--; const [b] = out.splice(i, 2).slice(1); out.splice(a, 0, { ...b, near: at }) }
    else { const [b] = out.splice(a, 2); out.splice(a + 1, 0, { ...b, near: at }) }
  }
  return out
}
/** The form a Marathi noun takes before an ending. */
function before(name: string, g: Word['g']): string {
  const n = name.replace(/चा /, 'च्या ').replace(/री$/, 'ऱ्या')
  if (/\d$/.test(n)) return n
  if (n.endsWith('रा')) return n.slice(0, -2) + 'ऱ्या'
  if (n.endsWith('ा')) return n.slice(0, -1) + (g === 'f' ? 'े' : '्या')
  return /[\u093E-\u094C]$/.test(n) ? n : n + (g === 'f' ? 'ी' : 'ा')
}
let vocab: string[] | undefined
const vocabulary = () => vocab ??= [...new Set(WORDS.flatMap(w => w.en.flatMap(f => bare(f).split(' '))))].filter(w => w.length > 5)

/** A Marathi description or fault agrees with the thing it is about. */
const agree = (form: string, g: Word['g']) => { const f = form.split('/'); return f.length === 3 && !/\d/.test(form) ? f[{ m: 0, f: 1, n: 2 }[g ?? 'n']] : form }

function clause(ts: Token[], to: Lang): string {
  const verb = ts.find(t => t.w?.kind === 'v')?.w, fault = ts.find(t => t.w?.kind === 'p')?.w
  const last = [...ts].reverse().find(t => t.w?.kind === 'n' && !t.near)?.w
  const thing = ts.filter(t => t.w !== verb && t.w !== fault || !t.w).map((t, i, all) => {
    if (t.near && t.w) {
      if (to === 'en') return `${t.near} the ${t.w.en[0]}`
      const g = all.slice(i + 1).find(x => x.w?.kind === 'n' && !x.near)?.w?.g
      return before(t.w.mr[0], t.w.g) + { on: 'वरील', in: 'तील', of: agree('चा/ची/चे', g) }[t.near]
    }
    if (!t.w) return t.join ? t.raw : to === 'en' ? latin(t.raw) : t.raw
    return to === 'en' ? t.w.en[0] : agree(t.w.mr[0], t.w.kind === 'a' ? all.slice(i).find(x => x.w?.kind === 'n')?.w?.g : t.w.g)
  }).join(' ')
  if (to === 'en') {
    // “Text cannot be read”, “Send the full page”.
    const what = verb && thing && !/^(the|a|an|all|this|last|parent|father|applicant|talathi)\b/i.test(thing) ? `the ${thing}` : thing
    const many = ts.some(t => t.raw === 'and') || ts.some(t => t.w?.en[0] === 'documents')
    const wrong = many ? fault?.en[0].replace(/^is /, 'are ').replace(/^has /, 'have ').replace(/^does /, 'do ') : fault?.en[0]
    return upper([what ? verb?.en[0] : verb?.en[0].replace(/ in$/, ''), what, wrong].filter(Boolean).join(' '))
  }
  const many = last?.en[0] === 'documents', wrong = fault && agree(fault.mr[0], last?.g)
  return [thing, many ? wrong?.replace(/(आहे|नाही)$/, m => m === 'आहे' ? 'आहेत' : 'नाहीत') : wrong, verb?.mr[0]].filter(Boolean).join(' ')
}

const loose = (ts: Token[]) => ts.some(t => !t.w && !t.join && !/^[\d./-]+$/.test(t.raw))
/** Only simple sentences are put together: one thing, one thing wrong or asked for, and at most one place. */
function simple(ts: Token[]): boolean {
  const count = (k: Word['kind']) => ts.filter(t => t.w?.kind === k && !t.near).length, joined = ts.some(t => t.join) ? 1 : 0
  const end = ts.filter(t => t.w?.kind === 'n' || t.w?.kind === 'a').pop()
  return !loose(ts) && count('n') <= 1 + joined && count('p') + count('v') <= 1 && ts.filter(t => t.near).length <= 1 && end?.w?.kind !== 'a' && !ts[ts.length - 1]?.join && !ts[0]?.join && !ts.some(t => t.raw === 'with' || t.raw === 'सह')
}
function byWords(s: string, from: Lang): { text: string; ok: boolean } {
  const ts = tokens(s, from), parts: Token[][] = [[]], to = from === 'en' ? 'mr' : 'en'
  for (const t of ts) {
    const now = parts[parts.length - 1], k = t.w?.kind, has = (x: string) => now.some(y => y.w?.kind === x)
    // English puts the action first and Marathi puts it last, so a new clause starts at different places.
    const fresh = from === 'en' ? (k === 'v' && (has('p') || has('v'))) || (has('p') && has('n') && (k === 'n' || k === 'a')) || (k === 'p' && has('p')) : has('v') || (has('p') && !t.join)
    if (fresh) parts.push([t]); else now.push(t)
  }
  const full = parts.filter(p => p.length)
  return { text: full.map(p => clause(p, to)).join('. '), ok: full.length > 0 && full.every(simple) && (full.length === 1 || full.every(p => p.some(t => t.w?.kind === 'n') && p.some(t => t.w?.kind === 'p' || t.w?.kind === 'v'))) }
}

/** Marathi letters written in English ones, so that a name can be read. */
const C: Record<string, string> = { क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n', प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h', ळ: 'l' }
const V: Record<string, string> = { 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ru', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॅ': 'a', 'ॉ': 'o' }
const S: Record<string, string> = { अ: 'a', आ: 'a', इ: 'i', ई: 'i', उ: 'u', ऊ: 'u', ऋ: 'ru', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', ऑ: 'o', 'ं': 'n', 'ः': 'h', 'ँ': 'n' }
export function latin(word: string): string {
  if (langOf(word) === 'en') return word
  const ch = [...word.normalize('NFD').replace(/\u093C/g, '').normalize('NFC')], out = ch.map((x, i) => {
    if (!C[x]) return V[x] ?? S[x] ?? (x === '्' ? '' : x)
    const n = ch[i + 1], vowelNext = n && (V[n] || n === '्')
    return C[x] + (vowelNext || !n || (i > 0 && C[n] && ch[i + 2] && V[ch[i + 2]]) ? '' : 'a')
  }).join('')
  return upper(out)
}

const FULL_STOP = /[.?!।]$/
/** Sentences, without breaking 7/12, C01: or “Rs. 500”. */
const sentences = (s: string) => s.trim().split(/(?<=[.?!।])\s+(?=\S)/)

function sentence(s: string, from: Lang): Reading {
  const to = from === 'en' ? 'mr' : 'en', hit = wrote(s, to) ?? table()[from].get(bare(s)) ?? PLAIN.find(p => bare(p[from]) === bare(s))?.[to]
  if (hit) return { text: hit, how: 'written' }
  for (const f of [...FORMS, ...QUESTION]) {
    const [a, b] = f[from].split(GAP), end = b.replace(/\.$/, '')
    const body = s.trim().replace(/\.$/, '')
    if (a.length + end.length > 6 && body.startsWith(a) && body.endsWith(end)) { const d = body.slice(a.length, body.length - end.length || undefined), r = part(d, to); return { text: f[to].replace(GAP, r.text), how: r.how === 'written' || r.how === 'none' ? 'written' : 'words' } }
  }
  const w = byWords(s, from)
  return w.ok ? { text: w.text + (FULL_STOP.test(s.trim()) && !FULL_STOP.test(w.text) ? '.' : ''), how: 'words' } : { text: s, how: 'none' }
}

/** A short text, such as the name of a document or a corrected value. What is not known is kept, spelled in English letters. */
export function part(text: string, to: Lang): Reading {
  const from = langOf(text)
  if (from === to || !text.trim()) return { text, how: 'written' }
  const hit = table()[from].get(bare(text))
  if (hit) return { text: hit.replace(/[.।]$/, ''), how: 'written' }
  const w = byWords(text, from)
  if (w.ok) return { text: w.text, how: 'words' }
  return to === 'en' ? { text: text.split(/\s+/).map(latin).join(' '), how: 'words' } : { text, how: 'none' }
}

const seen = new Map<string, Reading>()
export function read(text: string, to: Lang): Reading {
  const key = to + text, old = seen.get(key)
  if (old) return old
  const r = work(text, to); seen.set(key, r)
  return r
}
function work(text: string, to: Lang): Reading {
  const from = langOf(text), rows = text.split('\n').filter(x => x.trim())
  // A question with several points keeps one point on each line.
  if (from !== to && rows.length > 1) { const all = rows.map(r => work(r, to)); if (all.every(r => r.how === 'written' || r.how === 'words')) return { text: all.map(r => r.text).join('\n'), how: all.every(r => r.how === 'written') ? 'written' : 'words' } }
  if (from === to || !text.trim()) return { text, how: 'written' }
  const list = sentences(text), out: Reading[] = []
  for (let i = 0; i < list.length;) {
    let j = list.length
    for (; j > i + 1; j--) { const some = list.slice(i, j).join(' '), hit = wrote(some, to) ?? table()[from].get(bare(some)); if (hit) { out.push({ text: hit, how: 'written' }); break } }
    if (j === i + 1) out.push(sentence(list[i], from))
    i = j
  }
  if (out.some(r => r.how === 'none')) {
    const about = readRemark(redact(text)), p = PROBLEMS[about.problem]
    return scopeOf(text, 'form_entry').kind === 'plain' && about.sure >= SURE && about.problem !== 'vague' ? { text: to === 'en' ? `This seems to be about ${p.about.en}.` : `हे ${p.about.mr} आहे असे दिसते.`, how: 'subject' } : { text: '', how: 'none' }
  }
  return { text: out.map(r => r.text).join(' '), how: out.every(r => r.how === 'written') ? 'written' : 'words' }
}

/** For a detail an officer types once and applicants read in either language. */
export const both = (text: string): L => {
  const from = langOf(text), to = from === 'en' ? 'mr' : 'en', r = part(text, to)
  return { [from]: text, [to]: r.how === 'written' ? r.text : text } as unknown as L
}
