/**
 * Trains both models: the remark reader (what a remark is about) and the question model (what it leaves open).
 * Writes src/reader/weights.ts, src/reader/ask-weights.ts and src/reader/report.json.
 * Run: npm run train     Needs nothing but Node 22.18 or later. The same input always gives the same weights.
 */
import { writeFileSync } from 'node:fs'
import { features, plain, SIZE } from '../src/reader/features.ts'
import { PROBLEM_IDS, type ProblemId } from '../src/reader/problems.ts'
import { REAL_REMARKS } from '../src/data/remarks.ts'
import { DOCS, DOCS_MR, PHRASES } from './phrases.ts'
import { LABELS } from './labels.ts'
import { ANSWERS, BY_FIELD, MORE, OPEN } from './questions.ts'
import { ASK_IDS, FITS, type AskId } from '../src/reader/asks.ts'
import type { Field } from '../src/engine/types.ts'

let seed = 516
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const any = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)]

/** The slips people make in a hurry: a dropped, doubled or swapped letter, all capitals, a shortened word. */
function slip(s: string): string {
  if (rnd() < 0.12) s = s.replace(/certificate/, any(['cert', 'certi', 'certificat'])).replace(/documents?/, any(['doc', 'docs', 'document'])).replace(/upload/, any(['uplod', 'uplaod', 'upload'])).replace(/please|kindly/, 'pls')
  const latin = /[a-z]/.test(s)
  if (latin && rnd() < 0.35) { const i = 1 + Math.floor(rnd() * (s.length - 2)), c = s[i]; if (/[a-z]/.test(c)) s = rnd() < 0.5 ? s.slice(0, i) + s.slice(i + 1) : rnd() < 0.5 ? s.slice(0, i) + c + s.slice(i) : s.slice(0, i) + s[i + 1] + c + s.slice(i + 2) }
  return s
}
interface Row { text: string; y: number; group: string }
const published = new Set(REAL_REMARKS.map(r => plain(r.text)))
const rows = new Map<string, Row>()
for (const [y, id] of PROBLEM_IDS.entries()) for (const p of PHRASES[id]) {
  const docs = p.includes('{D}') ? DOCS_MR : p.includes('{d}') ? DOCS : ['']
  for (const d of docs) for (let k = 0; k < (docs.length === 1 ? 8 : 2); k++) {
    const text = slip(p.replace(/\{d\}|\{D\}/, d).replace(/\s+/g, ' ').trim()), key = plain(text)
    // A published wording never goes into training, not even by coincidence.
    if (key && !published.has(key)) rows.set(`${id}|${key}`, { text, y, group: p })
  }
}
const all = [...rows.values()]
/** Whole phrases are held back, not just some of their variations, so the score is for wording it has not met. */
const phrases = [...new Set(all.map(r => `${r.y}|${r.group}`))], held = new Set(phrases.filter(() => rnd() < 0.15))
const heldOut = all.filter(r => held.has(`${r.y}|${r.group}`))

const n = PROBLEM_IDS.length
function fit(data: Row[], rounds = 40) {
  const W = new Float64Array(SIZE * n), B = new Float64Array(n), X = data.map(r => [...features(r.text)]), size = data.reduce((a, r) => (a[r.y]++, a), new Array(n).fill(0))
  const order = data.map((_, i) => i)
  for (let e = 0; e < rounds; e++) {
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]] }
    const rate = 1.2 / (1 + e * 0.12)
    for (const i of order) {
      const s = Array.from(B); for (const [k, v] of X[i]) for (let c = 0; c < n; c++) s[c] += W[k * n + c] * v
      const top = Math.max(...s), x = s.map(a => Math.exp(a - top)), sum = x.reduce((a, b) => a + b), share = Math.min(3, data.length / n / size[data[i].y])
      for (let c = 0; c < n; c++) {
        const g = (x[c] / sum - (c === data[i].y ? 1 : 0)) * rate * share
        B[c] -= g * 0.1; for (const [k, v] of X[i]) W[k * n + c] -= g * v + rate * 2e-5 * W[k * n + c]
      }
    }
  }
  return { W, B }
}
const guess = ({ W, B }: { W: Float64Array; B: Float64Array }, text: string) => { const s = Array.from(B); for (const [k, v] of features(text)) for (let c = 0; c < n; c++) s[c] += W[k * n + c] * v; return s.indexOf(Math.max(...s)) }

const check = fit(all.filter(r => !heldOut.includes(r)))
const right = heldOut.filter(r => guess(check, r.text) === r.y).length

const final = fit(all), max = Math.max(...final.W.map(Math.abs)), scale = max / 127
const bytes = Uint8Array.from(final.W, w => Math.round(w / scale) & 255)
writeFileSync(new URL('../src/reader/weights.ts', import.meta.url), `// Written by model/train.ts. Do not edit.\nexport const SCALE = ${scale}\nexport const BIAS = ${JSON.stringify(Array.from(final.B, b => +b.toFixed(5)))}\nexport const WEIGHTS = '${Buffer.from(bytes).toString('base64')}'\n`)

/* ---------- The question model: one yes-or-no score for each detail a reply may have to settle. ---------- */

interface Open { text: string; field: Field; want: boolean[]; group: string; weight: number }
const FIELD_IDS: Field[] = ['income_proof', 'identity_proof', 'address_proof', 'age_proof', 'self_declaration', 'form_entry']
const marks = (asks: AskId[]) => ASK_IDS.map(a => asks.includes(a)), open: Open[] = []
for (const id of PROBLEM_IDS) for (const p of PHRASES[id]) {
  const docs = p.includes('{D}') ? DOCS_MR : p.includes('{d}') ? DOCS : ['', '', ''], asks = OPEN[id].find(([words]) => words.test(p))![1]
  for (const d of docs) {
    const text = slip(p.replace(/\{d\}|\{D\}/, d).replace(/\s+/g, ' ').trim()), field = any(FIELD_IDS), special = id === 'vague' ? BY_FIELD[field] : undefined
    if (text && !published.has(plain(text))) open.push({ text, field, want: marks(special ? [special] : asks), group: p, weight: 1 })
  }
}
for (const [asks, texts] of MORE) for (const t of texts) for (let k = 0; k < 6; k++) open.push({ text: k ? slip(t) : t, field: any(FIELD_IDS), want: marks(asks), group: t, weight: 1 })
// What the officers' answers settled. Published wording is used here only with its made-up answers, and is not part of the score below.
const kindOf = (t: string) => LABELS[t] ?? PROBLEM_IDS[guess(final, t)], usual = (t: string) => OPEN[kindOf(t)].find(([words]) => words.test(t.toLowerCase()))![1]
const fromAnswers = ANSWERS.flatMap(a => Array.from({ length: a.n }, (): Open => ({ text: a.text, field: a.field, want: marks([...a.asks, ...usual(a.text)]), group: `answer:${a.text}`, weight: 1 })))

const m = ASK_IDS.length
function fitAsks(data: Open[], rounds = 30) {
  const W = new Float64Array(SIZE * m), B = new Float64Array(m).fill(-2), X = data.map(r => [...features(r.text, [`f:${r.field}`])]), order = data.map((_, i) => i)
  for (let e = 0; e < rounds; e++) {
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]] }
    const rate = 1.4 / (1 + e * 0.12)
    for (const i of order) {
      const z = Array.from(B); for (const [k, v] of X[i]) for (let c = 0; c < m; c++) z[c] += W[k * m + c] * v
      for (let c = 0; c < m; c++) {
        const g = (1 / (1 + Math.exp(-z[c])) - (data[i].want[c] ? 1 : 0)) * rate * data[i].weight
        B[c] -= g * 0.05; for (const [k, v] of X[i]) W[k * m + c] -= g * v + rate * 1e-5 * W[k * m + c]
      }
    }
  }
  return { W, B }
}
const groups = [...new Set(open.map(r => r.group))], kept = new Set(groups.filter(() => rnd() < 0.15)), tested = open.filter(r => kept.has(r.group))
const trial = fitAsks([...open.filter(r => !kept.has(r.group)), ...fromAnswers])
let first = 0
for (const r of tested) {
  const z = Array.from(trial.B); for (const [k, v] of features(r.text, [`f:${r.field}`])) for (let c = 0; c < m; c++) z[c] += trial.W[k * m + c] * v
  if (r.want[z.indexOf(Math.max(...z))]) first++
}
const asks = fitAsks([...open, ...fromAnswers]), step = asks.W.reduce((a, w) => Math.max(a, Math.abs(w)), 0) / 127
writeFileSync(new URL('../src/reader/ask-weights.ts', import.meta.url), `// Written by model/train.ts. Do not edit.\nexport const SCALE = ${step}\nexport const BIAS = ${JSON.stringify(Array.from(asks.B, b => +b.toFixed(5)))}\nexport const WEIGHTS = '${Buffer.from(Uint8Array.from(asks.W, w => Math.round(w / step) & 255)).toString('base64')}'\n`)
for (const id of PROBLEM_IDS) if (!FITS[id].length) throw new Error(id)

const { readRemark } = await import('../src/reader/read.ts')
const real = REAL_REMARKS.map(r => ({ text: r.text, want: LABELS[r.text] as ProblemId, ...readRemark(r.text) }))
const ok = real.filter(r => r.want === r.problem).length, wrong = real.filter(r => r.want !== r.problem)
const report = { examples: all.length, phrases: phrases.length, kinds: n, heldOut: { of: heldOut.length, phrases: held.size, right }, published: { of: real.length, right: ok, wrong: wrong.map(r => ({ remark: r.text, expected: r.want, got: r.problem, sure: +r.sure.toFixed(2) })) },
  questions: { details: m, examples: open.length + fromAnswers.length, phrases: groups.length, answers: fromAnswers.length, heldOut: { phrases: kept.size, of: tested.length, right: first } } }
writeFileSync(new URL('../src/reader/report.json', import.meta.url), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify(report, null, 1))
