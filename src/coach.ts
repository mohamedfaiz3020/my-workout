/** What the app works out from the saved sets. All of it runs on the phone. */
import { addDays, fromKey, type PlanItem, type SetLog } from './logic'

export type Logs = Record<string, SetLog[]>
type Muscles = [ar: string, en: string, share: number][]

/** Warm-ups and drop sets are kept, but they are not one of the planned sets. */
export const counted = (l: SetLog) => !l.k
export const real = (l: SetLog) => l.k !== 'warm'
const round = (n: number, by = 0.25) => Math.round(n / by) * by

/** Estimated one-rep maximum (Epley). Above 12 reps it is a guess, so there is none. */
export const oneRep = (l: { w: number; r: number }) => (l.w > 0 && l.r >= 1 && l.r <= 12 ? (l.r === 1 ? l.w : l.w * (1 + l.r / 30)) : null)

export interface Best { w: number; r: number; one: number | null; date: string }
/** The best set of an exercise. With help from a machine, less weight is better. */
export function best(logs: Logs, key: string, assist = false, skip?: string): Best | null {
  let top: Best | null = null
  for (const date of Object.keys(logs).sort()) for (const l of logs[date]) {
    if (l.key !== key || !real(l) || l.id === skip || l.w <= 0) continue
    if (!top || (assist ? l.w < top.w : l.w > top.w) || (l.w === top.w && l.r > top.r)) top = { w: l.w, r: l.r, one: null, date }
  }
  return top
}
export function bestOne(logs: Logs, key: string, skip?: string) {
  let top = 0
  for (const day of Object.values(logs)) for (const l of day) if (l.key === key && real(l) && l.id !== skip) top = Math.max(top, oneRep(l) ?? 0)
  return top || null
}
/** Is this set a record? A first set is not, since there is nothing to beat. */
export function record(logs: Logs, set: SetLog, assist = false): 'weight' | 'reps' | 'one' | null {
  if (!real(set) || set.w <= 0) return null
  const old = best(logs, set.key, assist, set.id)
  if (!old) return null
  if (assist ? set.w < old.w : set.w > old.w) return 'weight'
  if (set.w === old.w && set.r > old.r) return 'reps'
  const was = bestOne(logs, set.key, set.id)
  if (!assist && was && (oneRep(set) ?? 0) > was + 0.01) return 'one'
  return null
}

export function stepFor(item: PlanItem, weight: number) {
  if (item.step) return item.step
  if (item.ex?.startsWith('dumbbell')) return weight < 10 ? 1 : 2
  return weight < 20 ? 1.25 : 2.5
}
export function range(reps: string): [number, number] | null {
  const n = (reps.match(/\d+/g) ?? []).map(Number).filter((x) => x > 0)
  return n.length ? [n[0], n[1] ?? n[0]] : null
}

export type Why = 'up' | 'reps' | 'hold' | 'deload' | 'gap'
export interface Advice { why: Why; sets: { w: number; r: number }[]; days: number }
/**
 * Double progression. All sets at the top of the rep range with something left: more weight, and reps start low again.
 * Not there yet: the same weight, one rep more. Three times without getting better: 10% less.
 */
export function advise(logs: Logs, item: PlanItem, key: string, today: string): Advice | null {
  const span = range(item.reps)
  if (!span || item.unit) return null
  const past = Object.keys(logs).filter((d) => d < today).sort().reverse()
    .map((date) => ({ date, sets: logs[date].filter((l) => l.uid === item.uid && l.key === key && counted(l)) })).filter((x) => x.sets.length)
  if (!past.length) return null
  const [low, high] = span
  const last = past[0].sets
  const days = Math.round((+fromKey(today) - +fromKey(past[0].date)) / 86400000)
  const same = last.map((l) => ({ w: l.w, r: l.r }))
  if (days > 21) return { why: 'gap', sets: same, days }
  const total = (x: SetLog[]) => x.reduce((n, l) => n + l.r, 0)
  const top = (x: SetLog[]) => Math.max(...x.map((l) => l.w))
  const [a, b, c] = past
  if (c && [b, c].every((x) => top(x.sets) === top(a.sets)) && top(a.sets) > 0 && total(a.sets) <= total(b.sets) && total(b.sets) <= total(c.sets) && last.some((l) => l.r < high)) {
    return { why: 'deload', sets: same.map((l) => ({ w: round(l.w * (item.assist ? 1.1 : 0.9), 0.25), r: low })), days }
  }
  const all = last.length >= item.sets && last.every((l) => l.r >= high)
  const easy = last.every((l) => l.rir == null || l.rir >= 1)
  if (all && easy && top(last) > 0) return { why: 'up', sets: same.map((l) => ({ w: l.w ? Math.max(0, round(l.w + (item.assist ? -1 : 1) * stepFor(item, l.w))) : 0, r: low })), days }
  if (all && !easy) return { why: 'hold', sets: same, days }
  return { why: 'reps', sets: same.map((l) => ({ w: l.w, r: Math.min(high, l.r + 1) > l.r ? l.r + 1 : l.r })), days }
}

/** Sets per muscle. A helping muscle counts for its share. */
export function muscleSets(logs: Logs, muscles: (key: string) => Muscles | undefined, days: string[]) {
  const out = new Map<string, number>()
  for (const d of days) for (const l of logs[d] ?? []) if (real(l)) for (const m of muscles(l.key) ?? []) out.set(m[1], (out.get(m[1]) ?? 0) + m[2])
  return out
}
/** Hours since a muscle did real work (a share of one half or more). */
export function lastWorked(logs: Logs, muscles: (key: string) => Muscles | undefined, now: number) {
  const out = new Map<string, number>()
  for (const [date, list] of Object.entries(logs)) for (const l of list) if (real(l)) for (const m of muscles(l.key) ?? []) {
    if (m[2] < 0.5) continue
    const hours = (now - (l.t || +fromKey(date) + 64800000)) / 3600000
    out.set(m[1], Math.min(out.get(m[1]) ?? Infinity, Math.max(0, hours)))
  }
  return out
}

/** Exercises for the same muscles on other equipment. */
export function alternatives<X extends { id: string; en: string; m: Muscles }>(all: X[], x: X, count = 10): X[] {
  const len = (m: Muscles) => Math.hypot(...m.map((o) => o[2])) || 1
  const mine = new Map(x.m.map((m) => [m[1], m[2]]))
  const kind = (id: string) => id.split('-')[0]
  const used = new Map<string, number>()
  return all
    .filter((o) => o.id !== x.id && o.m[0]?.[1] === x.m[0]?.[1] && !/stretch|swim|\brun|test|mobil|hold|jump|hop|sprint|cycling|snatch|clean|suspension/i.test(o.en))
    .map((o) => ({ o, s: o.m.reduce((n, m) => n + m[2] * (mine.get(m[1]) ?? 0), 0) / len(o.m) / len(x.m) + (kind(o.id) !== kind(x.id) ? 0.04 : 0) }))
    .sort((a, b) => b.s - a.s)
    .filter(({ o }) => { const n = used.get(kind(o.id)) ?? 0; used.set(kind(o.id), n + 1); return n < 3 })
    .slice(0, count).map(({ o }) => o)
}

export type Load = 'total' | 'plates' | 'side'
/** The plates for one side of the bar, largest first. `left` is what they cannot make. */
export function plates(weight: number, bar: number, load: Load, owned: number[]) {
  const side = load === 'side' ? weight : load === 'plates' ? weight / 2 : (weight - bar) / 2
  if (side < 0) return null
  let left = side
  const list: number[] = []
  for (const p of [...owned].sort((a, b) => b - a)) while (left >= p - 1e-9 && list.length < 20) { list.push(p); left -= p }
  return { list, left: Math.round(left * 100) / 100, side, total: load === 'total' ? weight : bar + side * 2 }
}

/** Weeks of a year, oldest first, each from Sunday to Saturday. Days to come are null. */
export function year(today: string) {
  const end = addDays(today, 6 - fromKey(today).getDay())
  return Array.from({ length: 53 }, (_, w) => Array.from({ length: 7 }, (_, d) => { const k = addDays(end, (w - 52) * 7 + d - 6); return k > today ? null : k }))
}
export function streak(logs: Logs, today: string) {
  let n = 0
  for (let start = addDays(today, -fromKey(today).getDay()), first = true; ; start = addDays(start, -7), first = false) {
    const on = [0, 1, 2, 3, 4, 5, 6].some((d) => logs[addDays(start, d)]?.length)
    if (on) n++
    else if (!first) return n
    if (n > 520) return n
  }
}
