import { describe, expect, it } from 'vitest'
import { advise, alternatives, lastWorked, muscleSets, oneRep, plates, record, streak, year, type Logs } from './coach'
import { catalog, byId } from './catalog'
import type { PlanItem, SetLog } from './logic'
const item: PlanItem = { uid: 'u', ex: 'barbell-bench-press', sets: 3, reps: '8-10', weight: 60, rest: 90 }
let n = 0
const set = (w: number, r: number, more: Partial<SetLog> = {}): SetLog => ({ id: `s${n++}`, uid: 'u', key: 'barbell-bench-press', w, r, t: 0, ...more })
const go = (logs: Logs, i = item) => advise(logs, i, 'barbell-bench-press', '2026-12-30')
describe('progression', () => {
  it('adds weight after all sets at the top', () => expect(go({ '2026-12-27': [set(60, 10), set(60, 10), set(60, 11, { rir: 1 })] })).toEqual({ why: 'up', days: 3, sets: Array(3).fill({ w: 62.5, r: 8 }) }))
  it('holds after a set to failure', () => expect(go({ '2026-12-27': [set(60, 10), set(60, 10), set(60, 10, { rir: 0 })] })?.why).toBe('hold'))
  it('never adds weight for missed reps or missed sets', () => {
    expect(go({ '2026-12-27': [set(60, 10), set(60, 9), set(60, 8)] })).toEqual({ why: 'reps', days: 3, sets: [{ w: 60, r: 10 }, { w: 60, r: 10 }, { w: 60, r: 9 }] })
    expect(go({ '2026-12-27': [set(60, 10), set(60, 10)] })?.why).toBe('reps')
  })
  it('goes lighter when stuck, and holds after a long break', () => {
    const s = () => [set(60, 9), set(60, 8), set(60, 8)]
    expect(go({ '2026-12-20': s(), '2026-12-23': s(), '2026-12-27': s() })).toMatchObject({ why: 'deload', sets: [{ w: 54, r: 8 }, {}, {}] })
    expect(go({ '2026-03-15': [set(60, 10), set(60, 10), set(60, 10)] })).toMatchObject({ why: 'gap', days: 290, sets: [{ w: 60, r: 10 }, {}, {}] })
  })
  it('turns around for assisted weight, and leaves warm-ups out', () => {
    expect(go({ '2026-12-27': [set(20, 5, { k: 'warm' }), set(30, 10), set(30, 10), set(30, 10)] }, { ...item, assist: true })?.sets).toEqual(Array(3).fill({ w: 27.5, r: 8 }))
  })
})
it('finds records', () => {
  const logs: Logs = { '2026-12-01': [set(60, 8)] }
  expect(record({}, set(60, 8))).toBe(null)
  expect(record(logs, set(62.5, 5))).toBe('weight')
  expect(record(logs, set(60, 9))).toBe('reps')
  expect(record(logs, set(57.5, 12))).toBe('one')
  expect(record(logs, set(60, 8))).toBe(null)
  expect(record(logs, set(80, 8, { k: 'warm' }))).toBe(null)
  expect(record(logs, set(50, 8), true)).toBe('weight')
  expect(oneRep({ w: 60, r: 20 })).toBe(null)
})
it('loads the bar', () => {
  const all = [25, 20, 15, 10, 5, 2.5, 1.25]
  expect(plates(100, 20, 'total', all)).toMatchObject({ list: [25, 15], left: 0 })
  expect(plates(15, 20, 'total', all)).toBe(null)
  expect(plates(15, 20, 'side', all)).toMatchObject({ list: [15], total: 50 })
  expect(plates(15, 20, 'plates', all)).toMatchObject({ list: [5, 2.5], total: 35 })
  expect(plates(61, 20, 'total', all)?.left).toBe(0.5)
})
it('offers other equipment for the same muscle', () => {
  for (const id of ['barbell-bench-press', 'lat-pulldown', 'barbell-squat', 'machine-leg-extension', 'dumbbell-lateral-raise', 'seated-leg-curl', 'barbell-curl']) {
    const list = alternatives(catalog, byId.get(id)!)
    console.log(id, list.slice(0, 5).map((x) => x.id).join(' '))
    expect(list.length).toBeGreaterThan(3)
    expect(list.every((x) => x.m[0][1] === byId.get(id)!.m[0][1])).toBe(true)
  }
})
it('maps muscles, the year and the streak', () => {
  const logs: Logs = { '2026-12-27': [set(60, 8), set(60, 8)], '2026-12-20': [set(60, 8)] }
  const of = (k: string) => byId.get(k)?.m
  expect(muscleSets(logs, of, ['2026-12-27']).get('Chest')).toBe(2)
  expect(lastWorked(logs, of, new Date(2026, 11, 28, 18).getTime()).get('Chest')).toBe(24)
  const y = year('2026-12-30')
  expect(y).toHaveLength(53); expect(y[52]).toEqual(['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', null, null, null])
  expect(streak(logs, '2026-12-30')).toBe(2)
  expect(streak({}, '2026-12-30')).toBe(0)
})
