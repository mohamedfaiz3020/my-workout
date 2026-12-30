/** Pure rules of the app: dates, meals, water, the meal planner and calendar export. */
export type Slot = 'breakfast' | 'lunch' | 'dinner' | 'snack'
export interface Meal {
  id: string; name: string; kcal: number
  protein?: number; carbs?: number; fat?: number; fiber?: number
  serving?: string; ingredients?: string; notes?: string; slots: Slot[]
  parts?: Part[]
}
/** One food in a meal: how much of it, and its values per 100 g. */
export interface Part { name: string; g: number; kcal: number; p: number; c: number; f: number }
export function sumParts(parts: Part[]) {
  const add = (k: 'kcal' | 'p' | 'c' | 'f') => parts.reduce((n, x) => n + (x[k] * x.g) / 100, 0)
  const one = (n: number) => Math.round(n * 10) / 10
  return { kcal: Math.round(add('kcal')), protein: one(add('p')), carbs: one(add('c')), fat: one(add('f')) }
}
export interface Eaten { id: string; mealId?: string; planId?: string; name: string; kcal: number; protein?: number; carbs?: number; fat?: number; t: number }
export interface Planned { id: string; mealId: string; slot: Slot }
export interface Target { w: number; r: number; rir?: number }
export interface PlanItem { uid: string; ex?: string; name?: string; sets: number; reps: string; weight: number | null; rest: number; rir?: number | null; note?: string; star?: boolean; unit?: 'min'; step?: number; assist?: boolean; link?: boolean; targets?: Target[] }
export interface PlanDay { name: string; items: PlanItem[] }
export interface SetLog { id: string; key: string; w: number; r: number; t: number; uid?: string; rir?: number; k?: 'warm' | 'drop' }
export interface Reminder { id: string; kind: 'workout' | 'water' | 'meal' | 'custom'; on: boolean; days: number[]; times: string[]; text: string }

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export function fromKey(key: string) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export function addDays(key: string, n: number) {
  const d = fromKey(key)
  d.setDate(d.getDate() + n)
  return dayKey(d)
}

/** Reads a number typed with Arabic, Persian or Latin digits. Empty or unreadable text is null. */
export function readNumber(text: string): number | null {
  const s = text
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x6f0))
    .replace(/[٫,،]/g, '.')
    .trim()
  if (!/^\d+(\.\d*)?$|^\.\d+$/.test(s)) return null
  return Number(s)
}

/** Calories are the only field a meal must have. */
export function validKcal(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= 10000
}

export const keyOf = (item: PlanItem) => item.name ? `custom:${item.name.trim().toLowerCase()}` : (item.ex ?? '')

export function normalize(text: string) {
  return text.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ًٌٍَُِّْـ]/g, '').replace(/[-/()]/g, ' ').replace(/\s+/g, ' ').trim()
}
export function matches(haystack: string, query: string) {
  const h = normalize(haystack)
  return normalize(query).split(' ').every((w) => h.includes(w))
}

const PATTERN: Record<number, Slot[]> = {
  2: ['lunch', 'dinner'],
  3: ['breakfast', 'lunch', 'dinner'],
  4: ['breakfast', 'lunch', 'snack', 'dinner'],
  5: ['breakfast', 'snack', 'lunch', 'snack', 'dinner'],
}

const fits = (meals: Meal[], slot: Slot) => {
  const tagged = meals.filter((m) => !m.slots.length || m.slots.includes(slot))
  return tagged.length ? tagged : meals
}

/** One day from the saved meals: close to the target, and different from the days before. */
export function planDay(meals: Meal[], target: number | null, count: number, used: Map<string, number>, random = Math.random): Planned[] {
  if (!meals.length) return []
  const slots = PATTERN[count] ?? PATTERN[3]
  const choices = slots.map((slot) => fits(meals, slot))
  let best: Meal[] = []
  let score = Infinity
  for (let i = 0; i < 1500; i++) {
    const pick = choices.map((list) => list[Math.floor(random() * list.length)])
    const kcal = pick.reduce((sum, m) => sum + m.kcal, 0)
    const twice = pick.length - new Set(pick.map((m) => m.id)).size
    const old = pick.reduce((sum, m) => sum + (used.get(m.id) ?? 0), 0)
    const now = (target ? (Math.abs(kcal - target) / target) * 6 : 0) + twice * 0.6 + old * 0.15 + random() * 0.05
    if (now < score) [score, best] = [now, pick]
  }
  return best.map((m, i) => ({ id: uid(), mealId: m.id, slot: slots[i] }))
}

export function planWeek(meals: Meal[], target: number | null, count: number, start: string, random = Math.random) {
  const used = new Map<string, number>()
  const days: Record<string, Planned[]> = {}
  for (let i = 0; i < 7; i++) {
    for (const [id, n] of used) used.set(id, n * 0.6)
    const day = planDay(meals, target, count, used, random)
    for (const p of day) used.set(p.mealId, (used.get(p.mealId) ?? 0) + 1)
    days[addDays(start, i)] = day
  }
  return days
}

/** Another saved meal for one place in the plan, with calories as close as possible. */
export function swapMeal(meals: Meal[], planned: Planned, today: Planned[], random = Math.random): string {
  const now = meals.find((m) => m.id === planned.mealId)
  const others = fits(meals, planned.slot).filter((m) => m.id !== planned.mealId)
  if (!others.length) return planned.mealId
  const fresh = others.filter((m) => !today.some((p) => p.mealId === m.id))
  const list = (fresh.length ? fresh : others).sort((a, b) => Math.abs(a.kcal - (now?.kcal ?? 0)) - Math.abs(b.kcal - (now?.kcal ?? 0)))
  return list[Math.floor(random() * Math.min(3, list.length))].id
}

export function spread(from: string, to: string, hours: number) {
  const min = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))
  const out: string[] = []
  for (let t = min(from); t <= min(to) && out.length < 24; t += Math.max(0.5, hours) * 60) {
    out.push(`${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.round(t % 60)).padStart(2, '0')}`)
  }
  return out
}

const ICS_DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']
const esc = (s: string) => s.replace(/[\\;,]/g, (c) => '\\' + c).replace(/\r?\n/g, '\\n')

/** A calendar file with alarms. Times have no zone, so they follow the phone. */
export function calendar(reminders: Reminder[], now = new Date()) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tamreeni//AR', 'CALSCALE:GREGORIAN']
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, '')
  for (const r of reminders) {
    if (!r.on || !r.days.length) continue
    for (const time of r.times) {
      const first = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Number(time.slice(0, 2)), Number(time.slice(3)))
      while (!r.days.includes(first.getDay()) || first < now) first.setDate(first.getDate() + 1)
      const at = (d: Date) => `${dayKey(d).replace(/-/g, '')}T${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}00`
      lines.push('BEGIN:VEVENT', `UID:${r.id}-${time.replace(':', '')}@tamreeni`, `DTSTAMP:${stamp}`, `DTSTART:${at(first)}`, `DTEND:${at(new Date(+first + 300000))}`,
        `RRULE:FREQ=WEEKLY;BYDAY=${r.days.map((d) => ICS_DAYS[d]).join(',')}`, `SUMMARY:${esc(r.text)}`, 'TRANSP:TRANSPARENT',
        'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(r.text)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT')
    }
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n') + '\r\n'
}
