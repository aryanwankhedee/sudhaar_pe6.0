import { features, SIZE } from './features.ts'
import { PROBLEM_IDS, type ProblemId } from './problems.ts'
import { BIAS, SCALE, WEIGHTS } from './weights.ts'

/**
 * The remark reader: a small text classifier trained for this project (see model/). It runs on this device,
 * uses no internet service, and learns nothing from the people who use the page. It only sorts a remark into
 * one of the problems in problems.ts. It cannot write text and it cannot approve a correction.
 */
const bytes = atob(WEIGHTS), n = PROBLEM_IDS.length
const weight = (k: number, c: number) => { const b = bytes.charCodeAt(k * n + c); return (b > 127 ? b - 256 : b) * SCALE }

export interface Reading { problem: ProblemId; sure: number; ranked: { problem: ProblemId; p: number }[] }
/** Below this it says "not sure" and the remark is treated as unclear. */
export const SURE = 0.45

export function readRemark(text: string): Reading {
  const score = [...BIAS]
  for (const [k, v] of features(text)) if (k < SIZE) for (let c = 0; c < n; c++) score[c] += weight(k, c) * v
  const top = Math.max(...score), e = score.map(s => Math.exp(s - top)), sum = e.reduce((a, b) => a + b, 0)
  const ranked = e.map((x, c) => ({ problem: PROBLEM_IDS[c], p: x / sum })).sort((a, b) => b.p - a.p)
  return { problem: ranked[0].p >= SURE ? ranked[0].problem : 'vague', sure: ranked[0].p, ranked }
}
