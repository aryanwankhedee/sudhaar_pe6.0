/**
 * Trains the remark reader and writes src/reader/weights.ts and src/reader/report.json.
 * Run: npm run train     Needs nothing but Node 22.18 or later. The same input always gives the same weights.
 */
import { writeFileSync } from 'node:fs'
import { features, plain, SIZE } from '../src/reader/features.ts'
import { PROBLEM_IDS, type ProblemId } from '../src/reader/problems.ts'
import { REAL_REMARKS } from '../src/data/remarks.ts'
import { DOCS, DOCS_MR, PHRASES } from './phrases.ts'
import { LABELS } from './labels.ts'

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

const { readRemark } = await import('../src/reader/read.ts')
const real = REAL_REMARKS.map(r => ({ text: r.text, want: LABELS[r.text] as ProblemId, ...readRemark(r.text) }))
const ok = real.filter(r => r.want === r.problem).length, wrong = real.filter(r => r.want !== r.problem)
const report = { examples: all.length, phrases: phrases.length, kinds: n, heldOut: { of: heldOut.length, phrases: held.size, right }, published: { of: real.length, right: ok, wrong: wrong.map(r => ({ remark: r.text, expected: r.want, got: r.problem, sure: +r.sure.toFixed(2) })) } }
writeFileSync(new URL('../src/reader/report.json', import.meta.url), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify(report, null, 1))
