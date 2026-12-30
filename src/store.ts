import { useSyncExternalStore } from 'react'
import type { Load } from './coach'
import type { Eaten, Meal, PlanDay, Planned, Reminder, SetLog } from './logic'

/** A food the person added, per 100 g. */
export interface OwnFood { id: string; name: string; kcal: number; p: number; c: number; f: number }
export interface Water { id: string; ml: number; t: number }
export interface Whoop { url: string; key: string; on: boolean; linked: boolean; data?: WhoopData; at?: number }
export interface WhoopData { recovery?: number | null; hrv?: number | null; rhr?: number | null; sleep?: number | null; strain?: number | null; kcal?: number | null; workouts?: { sport: string; strain: number | null; kcal: number | null; avg: number | null; start: string }[] }
export interface State {
  v: 1
  lang: 'ar' | 'en'
  mode: 'system' | 'light' | 'dark'
  sex: 'male' | 'female'
  plan: Record<number, PlanDay>
  logs: Record<string, SetLog[]>
  water: Record<string, Water[]>
  waterGoal: number
  cup: number
  meals: Meal[]
  foods: OwnFood[]
  body: Record<string, number>
  bodyGoal: number | null
  bar: { kg: number; load: Load; owned: number[] }
  auto: boolean
  swaps: Record<string, Record<string, string>>
  eaten: Record<string, Eaten[]>
  mealPlan: Record<string, Planned[]>
  mealsPerDay: number
  kcalGoal: number | null
  reminders: Reminder[]
  whoop: Whoop
}

const KEY = 'tamreeni.v1'
const all = [0, 1, 2, 3, 4, 5, 6]
export const fresh = (): State => ({
  v: 1, lang: 'ar', mode: 'dark', sex: 'male',
  plan: Object.fromEntries(all.map((d) => [d, { name: '', items: [] }])),
  logs: {}, water: {}, waterGoal: 2500, cup: 250, meals: [], foods: [], body: {}, bodyGoal: null, bar: { kg: 20, load: 'total', owned: [25, 20, 15, 10, 5, 2.5, 1.25] }, auto: true, swaps: {}, eaten: {}, mealPlan: {}, mealsPerDay: 3, kcalGoal: null,
  reminders: [
    { id: 'workout', kind: 'workout', on: false, days: all, times: ['17:00'], text: 'وقت التمرين' },
    { id: 'water', kind: 'water', on: false, days: all, times: ['09:00', '11:00', '13:00', '15:00', '17:00', '19:00', '21:00'], text: 'اشرب علبة ماء' },
    { id: 'meal', kind: 'meal', on: false, days: all, times: ['08:00', '14:00', '20:00'], text: 'سجّل وجبتك' },
  ],
  whoop: { url: '', key: '', on: false, linked: false },
})

/** Checks a saved or imported state, and fills in what an older version did not have. */
export function revive(raw: unknown): State | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Partial<State>
  if (r.v !== 1 || !r.plan || typeof r.plan !== 'object' || !Array.isArray(r.meals)) return null
  const base = fresh()
  return { ...base, ...r, plan: { ...base.plan, ...r.plan }, whoop: { ...base.whoop, ...r.whoop } } as State
}

/** In the private preview the owner's plan comes with its weights and history. The public build does not contain it. */
export async function ownPlan() {
  if (!__PREVIEW__) return
  // The file is private and not in the repository.
  const file = Object.values(import.meta.glob<{ default: unknown }>('./data/myplan.json'))[0]
  if (!file) return
  const mine = (await file()).default as Pick<State, 'plan' | 'logs'>
  act('gym', state.lang === 'ar' ? 'صار جدولك' : 'Now your plan', (s) => ({ plan: { ...fresh().plan, ...mine.plan }, logs: { ...mine.logs, ...s.logs } }))
}

function read(): State {
  try {
    const text = localStorage.getItem(KEY)
    return (text && revive(JSON.parse(text))) || fresh()
  } catch {
    return fresh()
  }
}

let state = read()
export let saveFailed = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** The parts that one undo puts back together. */
const PARTS = {
  gym: ['plan', 'logs', 'swaps', 'body'],
  water: ['water'],
  food: ['meals', 'eaten', 'mealPlan'],
} as const
export type Part = keyof typeof PARTS
const past: Record<Part, Partial<State>[]> = { gym: [], water: [], food: [] }
let note: { part: Part; text: string; n: number } | null = null

function save(next: State) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
    saveFailed = false
  } catch {
    saveFailed = true
  }
  emit()
}

export const get = () => state
export const set = (patch: Partial<State>) => save({ ...state, ...patch })

/** A change that can be undone. */
export function act(part: Part, text: string, change: (s: State) => Partial<State>) {
  const before = Object.fromEntries(PARTS[part].map((k) => [k, state[k]])) as Partial<State>
  past[part] = [...past[part].slice(-29), before]
  note = { part, text, n: (note?.n ?? 0) + 1 }
  save({ ...state, ...change(state) })
}
export function undo(part: Part) {
  const before = past[part].pop()
  note = null
  if (before) save({ ...state, ...before })
}
export const canUndo = (part: Part) => past[part].length > 0
export const lastNote = () => note
export function clearNote() {
  note = null
  emit()
}
export function replaceAll(next: State) {
  for (const p of Object.keys(past) as Part[]) past[p] = []
  note = null
  save(next)
}

const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l))
export const useStore = () => useSyncExternalStore(subscribe, get)
export const useNote = () => useSyncExternalStore(subscribe, lastNote)
