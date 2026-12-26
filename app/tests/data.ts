import { testApplications } from '../src/data/testdata'
import { CASES } from '../src/engine/cases'
import { initial, outcomeFor, reduce, type State } from '../src/store'

/** The seven cases and the 120 made-up applications the tests run on. The service itself opens with three examples. */
export const withExamples = (s: State = initial()): State => ({ ...s, examples: true, cases: { ...s.cases, ...CASES() } })
export const withTestData = (s: State = initial()): State => {
  const cases = Object.fromEntries(testApplications().map(c => [c.id, c])), next = { ...s, cases: { ...cases, ...s.cases } }
  return Object.keys(cases).filter(id => outcomeFor(next, id).kind === 'withheld').reduce((n, id) => reduce(n, { t: 'observe', id }), next)
}
