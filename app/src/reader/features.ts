/** Turns a remark into numbers. Training and the page use this same file, so they always agree. */
export const SIZE = 4096

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return (h ^ (h >>> 13)) >>> 0 }
export const plain = (s: string) => s.normalize('NFC').toLowerCase().replace(/\[removed\]/g, ' ').replace(/[^\p{L}\p{M}\p{N}/]+/gu, ' ').trim()

/** Whole words, pairs of words, and runs of 3 to 5 letters. The runs are what let it read “uploded” and “vailed”. */
/** `extra` carries facts that are not words, such as the part of the application the remark is about. */
export function features(text: string, extra: string[] = []): Map<number, number> {
  const words = plain(text).split(' ').filter(Boolean), out = new Map<number, number>()
  const add = (s: string, w: number) => { const k = hash(s) % SIZE; out.set(k, (out.get(k) ?? 0) + w) }
  words.forEach((w, i) => {
    add(`w:${w}`, 1.5)
    if (i) add(`p:${words[i - 1]} ${w}`, 1)
    const p = `<${w}>`
    for (let n = 3; n <= 5; n++) for (let j = 0; j + n <= p.length; j++) add(`c:${p.slice(j, j + n)}`, 0.5)
  })
  extra.forEach(x => add(x, 1.5))
  const len = Math.hypot(...out.values()) || 1
  for (const [k, v] of out) out.set(k, v / len)
  return out
}
