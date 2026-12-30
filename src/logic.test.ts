import { describe, expect, it } from 'vitest'
import { sumParts, calendar, matches, planWeek, readNumber, spread, swapMeal, validKcal, type Meal } from './logic'
const meal = (id: string, kcal: number, slots: Meal['slots'] = []): Meal => ({ id, name: id, kcal, slots })
const meals = [meal('a', 400, ['breakfast']), meal('b', 500, ['breakfast']), meal('c', 800), meal('d', 650), meal('e', 900), meal('f', 200, ['snack']), meal('g', 700)]
describe('meals', () => {
  it('needs calories and nothing else', () => {
    expect([null, undefined, 0, -5, NaN, 20000].some(validKcal)).toBe(false)
    expect(validKcal(350)).toBe(true)
  })
  it('reads Arabic digits', () => {
    expect(readNumber('٢٥٠')).toBe(250)
    expect(readNumber('١٢٫٥')).toBe(12.5)
    expect(readNumber('abc')).toBe(null)
    expect(readNumber('')).toBe(null)
  })
  it('plans seven days from saved meals only, near the target', () => {
    for (let k = 0; k < 20; k++) {
      const week = planWeek(meals, 2100, 4, '2026-12-28')
      expect(Object.keys(week)).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'])
      const totals = Object.values(week).map((d) => d.reduce((s, p) => s + meals.find((m) => m.id === p.mealId)!.kcal, 0))
      for (const t of totals) expect(Math.abs(t - 2100)).toBeLessThan(350)
      for (const d of Object.values(week)) expect(['a', 'b', 'c', 'd', 'e', 'g']).toContain(d[0].mealId)
      expect(new Set(Object.values(week).map((d) => d.map((p) => p.mealId).join())).size).toBeGreaterThan(2)
    }
  })
  it('works with no meals and with one', () => {
    expect(planWeek([], 2000, 3, '2026-01-01')['2026-01-01']).toEqual([])
    expect(planWeek([meals[0]], null, 3, '2026-01-01')['2026-01-01']).toHaveLength(3)
    expect(swapMeal([meals[0]], { id: 'x', mealId: 'a', slot: 'lunch' }, [])).toBe('a')
  })
})
it('counts calories from the foods', () => {
  const rice = { name: 'r', g: 200, kcal: 130, p: 2.7, c: 28.2, f: 0.3 }, chicken = { name: 'c', g: 150, kcal: 165, p: 31, c: 0, f: 3.6 }
  expect(sumParts([rice, chicken])).toEqual({ kcal: 508, protein: 51.9, carbs: 56.4, fat: 6 })
  expect(sumParts([]).kcal).toBe(0)
})
it('searches in both languages', () => {
  expect(matches('سحب أرضي كيبل Seated Cable Row', 'ارضي')).toBe(true)
  expect(matches('سحب أرضي كيبل Seated Cable Row', 'row cable')).toBe(true)
  expect(matches('x', 'row')).toBe(false)
})
it('writes a calendar with alarms', () => {
  expect(spread('09:00', '13:00', 2)).toEqual(['09:00', '11:00', '13:00'])
  const now = new Date(2026, 11, 30, 16, 0)
  const text = calendar([{ id: 'w', kind: 'workout', on: true, days: [0, 3], times: ['17:00', '15:00'], text: 'تمرين, قوي' }], now)
  expect(text).toContain('DTSTART:20261230T170000')
  expect(text).toContain('DTSTART:20270103T150000')
  expect(text).toContain('BYDAY=SU,WE')
  expect(text).toContain('تمرين\\, قوي')
  expect(text.match(/BEGIN:VALARM/g)).toHaveLength(2)
})
