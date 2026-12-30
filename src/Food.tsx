import { lazy, Suspense, useRef, useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { Selector } from '@astryxdesign/core/Selector'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Token } from '@astryxdesign/core/Token'
import { VStack } from '@astryxdesign/core/VStack'
import { Check, Pencil, Plus, RefreshCw, ScanBarcode, Trash2, Undo2 } from 'lucide-react'
import foodList from './data/foods.json'
import { sumParts, type Part, addDays, dayKey, fromKey, matches, planDay, planWeek, swapMeal, uid, validKcal, type Eaten, type Meal, type Planned, type Slot } from './logic'
import { act, canUndo, get, set, undo, useStore } from './store'
import { dayName, fmt, L, Num, Sheet, shortDate } from './ui'

export const slotName = (s: Slot) => ({ breakfast: L('فطور', 'Breakfast'), lunch: L('غداء', 'Lunch'), dinner: L('عشاء', 'Dinner'), snack: L('سناك', 'Snack') })[s]
const SLOTS: Slot[] = ['breakfast', 'lunch', 'dinner', 'snack']
const macros = (m: { protein?: number; carbs?: number; fat?: number }) =>
  [[L('بروتين', 'P'), m.protein], [L('كارب', 'C'), m.carbs], [L('دهون', 'F'), m.fat]].filter((x) => x[1] != null).map((x) => `${x[0]} ${fmt(x[1] as number)}`).join(' · ')
const eat = (m: Meal, planId?: string): Eaten => ({ id: uid(), mealId: m.id, planId, name: m.name, kcal: m.kcal, protein: m.protein, carbs: m.carbs, fat: m.fat, t: Date.now() })

type Food = [ar: string, en: string, kcal: number, p: number, c: number, f: number, units: [ar: string, en: string, g: number][]]
const Scan = lazy(() => import('./Scan').then((m) => ({ default: m.Scan })))
const foods = foodList as unknown as Food[]

/** Pick the foods and how much of each. The calories add up by themselves. */
function Parts({ parts, change }: { parts: Part[]; change: (p: Part[]) => void }) {
  const s = useStore()
  const [q, setQ] = useState('')
  const [scan, setScan] = useState(false)
  const [own, setOwn] = useState<{ kcal: number | null; p: number | null; c: number | null; f: number | null } | null>(null)
  const all: Food[] = [...s.foods.map((o): Food => [o.name, o.name, o.kcal, o.p, o.c, o.f, []]), ...foods]
  const found = q.trim() ? all.filter((x) => matches(`${x[0]} ${x[1]}`, q)).slice(0, 12) : []
  const add = (x: Food) => { change([...parts, { name: L(x[0], x[1]), g: x[6][0]?.[2] ?? 100, kcal: x[2], p: x[3], c: x[4], f: x[5] }]); setQ(''); setOwn(null) }
  const unitsOf = (p: Part) => foods.find((x) => x[0] === p.name || x[1] === p.name)?.[6] ?? []
  const put = (i: number, g: number) => change(parts.map((p, k) => (k === i ? { ...p, g: Math.round(g * 10) / 10 } : p)))
  return (
    <VStack gap={3}>
      <TextInput size="lg" startIcon="search" hasClear label={L('وش أكلت؟ ابحث وأضف', 'What did you eat? Search and add')} value={q} onChange={(v) => { setQ(v); setOwn(null) }} placeholder={L('مثال: كبسة، بيض، رز، تمر', 'e.g. kabsa, egg, rice, dates')} />
      {!__PREVIEW__ && <Button size="lg" width="100%" icon={<Icon icon={ScanBarcode} />} label={L('صوّر باركود المنتج', 'Scan a barcode')} onClick={() => setScan(true)} />}
      {!__PREVIEW__ && scan && <Suspense><Scan close={() => setScan(false)} found={(p) => {
        setScan(false)
        const same = get().foods.find((o) => o.name === p.name)
        if (!same) set({ foods: [...get().foods, { id: uid(), name: p.name, kcal: p.kcal, p: p.p, c: p.c, f: p.f }] })
        change([...parts, p])
      }} /></Suspense>}
      {q.trim() && <div className="rows">
        {found.map((x) => <button key={x[0] + x[2]} className="row" onClick={() => add(x)}><span className="badge" style={{ width: 52 }}>{x[2]}</span><span><Text weight="semibold">{L(x[0], x[1])}</Text><Text type="supporting">{L('سعرة لكل 100 جم', 'kcal per 100 g')}{x[6][0] ? <> · {L(x[6][0][0], x[6][0][1])} <span className="num">{Math.round(x[2] * x[6][0][2] / 100)}</span></> : ''}</Text></span><Icon icon={Plus} color="secondary" /></button>)}
        {own ? <VStack gap={3} paddingBlock={3}>
          <Text weight="semibold">{L(`«${q.trim()}» لكل 100 جم (من ملصق المنتج)`, `“${q.trim()}” per 100 g (from the label)`)}</Text>
          <div className="two"><Num required label={L('السعرات', 'Calories')} value={own.kcal} onChange={(kcal) => setOwn({ ...own, kcal })} /><Num label={L('بروتين', 'Protein')} value={own.p} onChange={(p) => setOwn({ ...own, p })} /><Num label={L('كارب', 'Carbs')} value={own.c} onChange={(c) => setOwn({ ...own, c })} /><Num label={L('دهون', 'Fat')} value={own.f} onChange={(f) => setOwn({ ...own, f })} /></div>
          <Button isDisabled={own.kcal === null || own.kcal > 900} label={L('احفظ الصنف وأضفه', 'Save the food and add it')} onClick={() => { const o = { id: uid(), name: q.trim(), kcal: own.kcal!, p: own.p ?? 0, c: own.c ?? 0, f: own.f ?? 0 }; set({ foods: [...s.foods, o] }); add([o.name, o.name, o.kcal, o.p, o.c, o.f, []]) }} />
        </VStack> : <button className="row" onClick={() => setOwn({ kcal: null, p: null, c: null, f: null })}><span className="badge"><Icon icon={Plus} color="inherit" /></span><span><Text weight="semibold">{L(`أضف «${q.trim()}» كصنف جديد`, `Add “${q.trim()}” as a new food`)}</Text></span></button>}
      </div>}
      {parts.length > 0 && <div className="rows">{parts.map((p, i) => <VStack key={i} gap={2} paddingBlock={3}>
        <HStack justify="between" align="center"><VStack gap={0}><Text weight="semibold">{p.name}</Text><Text type="supporting"><span className="num">{Math.round(p.kcal * p.g / 100)}</span> {L('سعرة', 'kcal')}</Text></VStack><IconButton variant="ghost" label={L('احذف', 'Delete')} icon={<Icon icon={Trash2} />} onClick={() => change(parts.filter((_, k) => k !== i))} /></HStack>
        <HStack gap={2} align="end" wrap="wrap"><div style={{ width: 120 }}><Num label={L('الكمية (جم)', 'Amount (g)')} value={p.g} onChange={(g) => put(i, g ?? 0)} /></div>
          {unitsOf(p).map((u) => <Button key={u[1]} label={`+ ${L(u[0], u[1])}`} onClick={() => put(i, p.g + u[2])} />)}</HStack>
      </VStack>)}</div>}
    </VStack>
  )
}

function MealForm({ meal, close }: { meal: Meal | null; close: () => void }) {
  const [m, setM] = useState<Partial<Meal>>(meal ?? { slots: [] })
  const [bad, setBad] = useState(false)
  const parts = m.parts ?? []
  const setParts = (next: Part[]) => { const t = sumParts(next); setBad(false); setM({ ...m, parts: next, ...(next.length ? { kcal: t.kcal || undefined, protein: t.protein, carbs: t.carbs, fat: t.fat } : { kcal: undefined, protein: undefined, carbs: undefined, fat: undefined }) }) }
  const top = useRef<HTMLDivElement>(null)
  const n = (k: 'protein' | 'carbs' | 'fat' | 'fiber') => (v: number | null) => setM({ ...m, [k]: v ?? undefined })
  const save = (now: boolean, keep = true) => {
    if (!validKcal(m.kcal)) { setBad(true); return top.current?.scrollIntoView({ block: 'center' }) }
    const full: Meal = { ...m, id: meal?.id ?? uid(), name: m.name?.trim() || parts.map((p) => p.name).join(' + ').slice(0, 60) || L(`وجبة ${get().meals.length + 1}`, `Meal ${get().meals.length + 1}`), kcal: m.kcal, slots: m.slots ?? [] }
    act('food', meal ? L('انحفظ التعديل', 'Saved') : now ? (keep ? L('انحفظت الوجبة وتسجلت اليوم', 'Meal saved and logged') : L('تسجلت اليوم', 'Logged today')) : L('انحفظت الوجبة', 'Meal saved'), (s) => ({
      meals: meal ? s.meals.map((o) => (o.id === meal.id ? full : o)) : keep ? [...s.meals, full] : s.meals,
      ...(now ? { eaten: { ...s.eaten, [dayKey()]: [...(s.eaten[dayKey()] ?? []), eat(full)] } } : {}),
    }))
    close()
  }
  return (
    <Sheet open close={close} title={meal ? L('تعديل الوجبة', 'Edit meal') : L('وجبة جديدة', 'New meal')}>
      <Parts parts={parts} change={setParts} />
      {parts.length > 0 && <div className="lime" style={{ cursor: 'default' }}><span>{L('مجموع الوجبة', 'Meal total')}</span><span className="figure big"><b className="dot">{fmt(sumParts(parts).kcal)}</b> {L('سعرة', 'kcal')}</span><span>{macros(m)}</span></div>}
      <div ref={top}><Num required label={parts.length ? L('السعرات (محسوبة، وتقدر تعدّلها)', 'Calories (counted, you can change it)') : L('أو اكتب السعرات بنفسك', 'Or type the calories')} value={m.kcal ?? null} onChange={(v) => { setM({ ...m, kcal: v ?? undefined }); setBad(false) }} status={bad ? L('ما تنحفظ الوجبة بدون سعرات (من 1 إلى 10000)', 'A meal needs calories (1 to 10000)') : undefined} /></div>
      <TextInput size="lg" label={L('اسم الوجبة', 'Name')} value={m.name ?? ''} onChange={(name) => setM({ ...m, name })} placeholder={L('مثال: كبسة دجاج', 'e.g. Chicken kabsa')} />
      <VStack gap={2}><Text type="label">{L('مناسبة لـ', 'Good for')}</Text>
        <HStack gap={2} wrap="wrap">{SLOTS.map((s) => <Token key={s} size="lg" color={m.slots?.includes(s) ? 'green' : 'default'} label={slotName(s)} onClick={() => setM({ ...m, slots: m.slots?.includes(s) ? m.slots.filter((o) => o !== s) : [...(m.slots ?? []), s] })} />)}</HStack>
      </VStack>
      <div className="two">
        <Num label={L('بروتين (جم)', 'Protein (g)')} value={m.protein ?? null} onChange={n('protein')} />
        <Num label={L('كارب (جم)', 'Carbs (g)')} value={m.carbs ?? null} onChange={n('carbs')} />
        <Num label={L('دهون (جم)', 'Fat (g)')} value={m.fat ?? null} onChange={n('fat')} />
        <Num label={L('ألياف (جم)', 'Fiber (g)')} value={m.fiber ?? null} onChange={n('fiber')} />
      </div>
      <TextInput size="lg" label={L('الكمية', 'Serving')} value={m.serving ?? ''} onChange={(serving) => setM({ ...m, serving })} placeholder={L('مثال: صحن 350 جم', 'e.g. one plate, 350 g')} />
      <TextArea label={L('المكونات', 'Ingredients')} value={m.ingredients ?? ''} onChange={(ingredients) => setM({ ...m, ingredients })} />
      <TextArea label={L('ملاحظات', 'Notes')} rows={2} value={m.notes ?? ''} onChange={(notes) => setM({ ...m, notes })} />
      <Button variant="primary" size="lg" width="100%" label={L('احفظ الوجبة', 'Save meal')} onClick={() => save(false)} />
      {!meal && <Button size="lg" width="100%" label={L('احفظ وسجّلها اليوم', 'Save and log today')} onClick={() => save(true)} />}
      {!meal && <Button variant="ghost" size="lg" width="100%" label={L('سجّلها اليوم فقط بدون حفظ', 'Log today only')} onClick={() => save(true, false)} />}
      {meal && <Button variant="destructive" size="lg" width="100%" label={L('احذف الوجبة', 'Delete meal')} onClick={() => {
        act('food', L('انحذفت الوجبة', 'Meal deleted'), (s) => ({ meals: s.meals.filter((o) => o.id !== meal.id), mealPlan: Object.fromEntries(Object.entries(s.mealPlan).map(([d, l]) => [d, l.filter((p) => p.mealId !== meal.id)])) }))
        close()
      }} />}
    </Sheet>
  )
}

function Diary({ add }: { add: () => void }) {
  const s = useStore()
  const day = dayKey()
  const list = s.eaten[day] ?? []
  const sum = (k: 'kcal' | 'protein' | 'carbs' | 'fat') => list.reduce((n, e) => n + (e[k] ?? 0), 0)
  const [q, setQ] = useState('')
  const log = (m: Meal) => act('food', L(`تسجلت ${m.name}`, `${m.name} logged`), (st) => ({ eaten: { ...st.eaten, [day]: [...(st.eaten[day] ?? []), eat(m)] } }))
  return (
    <VStack gap={5}>
      <Card><VStack gap={3}>
        <span className="figure big"><b className="dot">{fmt(sum('kcal'))}</b> {s.kcalGoal ? `/ ${fmt(s.kcalGoal)} ` : ''}{L('سعرة', 'kcal')}</span>
        {s.kcalGoal ? <ProgressBar label={L('سعرات اليوم', 'Calories today')} isLabelHidden value={Math.min(sum('kcal'), s.kcalGoal)} max={s.kcalGoal} variant={sum('kcal') > s.kcalGoal * 1.05 ? 'warning' : 'accent'} /> : <Text type="supporting">{L('حدد هدف السعرات من تبويب «الجدول» إذا تبي.', 'Set a calorie goal in the Plan tab if you like.')}</Text>}
        <div className="three">{([['protein', 'بروتين', 'Protein'], ['carbs', 'كارب', 'Carbs'], ['fat', 'دهون', 'Fat']] as const).map(([k, ar, en]) => <VStack key={k} gap={0}><Text weight="semibold"><span className="num">{fmt(sum(k))}</span> {L('جم', 'g')}</Text><Text type="supporting">{L(ar, en)}</Text></VStack>)}</div>
      </VStack></Card>
      {list.length > 0 && <Card><VStack gap={2}><Heading level={3}>{L('أكلت اليوم', 'Eaten today')}</Heading><div className="rows">{list.map((e) => (
        <HStack key={e.id} justify="between" align="center" paddingBlock={2}>
          <VStack gap={0}><Text weight="semibold">{e.name}</Text><Text type="supporting"><span className="num">{fmt(e.kcal)}</span> {L('سعرة', 'kcal')}{macros(e) && ' · ' + macros(e)}</Text></VStack>
          <IconButton variant="ghost" label={L('احذف', 'Delete')} icon={<Icon icon={Trash2} />} onClick={() => act('food', L('انحذفت من اليوم', 'Removed'), (st) => ({ eaten: { ...st.eaten, [day]: st.eaten[day].filter((o) => o.id !== e.id) } }))} />
        </HStack>))}</div></VStack></Card>}
      <Card><VStack gap={3}>
        <Heading level={3}>{L('سجّل من وجباتي', 'Log one of my meals')}</Heading>
        {s.meals.length > 6 && <TextInput label={L('بحث', 'Search')} isLabelHidden startIcon="search" value={q} onChange={setQ} placeholder={L('ابحث في وجباتك', 'Search your meals')} />}
        {s.meals.length ? <div className="rows">{s.meals.filter((m) => !q || matches(m.name, q)).map((m) => (
          <button key={m.id} className="row" onClick={() => log(m)}><span className="badge"><Icon icon={Plus} color="inherit" /></span><span><Text weight="semibold">{m.name}</Text><Text type="supporting"><span className="num">{fmt(m.kcal)}</span> {L('سعرة', 'kcal')}</Text></span></button>))}</div>
          : <Text type="supporting">{L('ما عندك وجبات محفوظة للحين.', 'No saved meals yet.')}</Text>}
        <Button size="lg" width="100%" variant={s.meals.length ? 'secondary' : 'primary'} icon={<Icon icon={Plus} />} label={L('أضف أكل واحسب سعراته', 'Add food and count it')} onClick={add} />
      </VStack></Card>
    </VStack>
  )
}

function Meals({ edit }: { edit: (m: Meal | null) => void }) {
  const s = useStore()
  return (
    <VStack gap={4}>
      <Button variant="primary" size="lg" width="100%" icon={<Icon icon={Plus} />} label={L('وجبة جديدة', 'New meal')} onClick={() => edit(null)} />
      <Card>{s.meals.length ? <div className="rows">{s.meals.map((m) => (
        <button key={m.id} className="row" onClick={() => edit(m)}>
          <span className="badge" style={{ width: 52 }}>{fmt(m.kcal)}</span>
          <span><Text weight="semibold">{m.name}</Text><Text type="supporting">{[m.slots.map(slotName).join('، '), macros(m), m.serving].filter(Boolean).join(' · ') || L('سعرات فقط', 'Calories only')}</Text></span>
          <Icon icon={Pencil} color="secondary" />
        </button>))}</div> : <EmptyState title={L('ما فيه وجبات', 'No meals')} description={L('أضف وجباتك مرة وحدة، ويسوي لك التطبيق جدول منها.', 'Add your meals once, and the app builds a plan from them.')} />}</Card>
    </VStack>
  )
}

function Schedule({ add }: { add: () => void }) {
  const s = useStore()
  const [bad, setBad] = useState(false)
  const start = dayKey()
  const days = [0, 1, 2, 3, 4, 5, 6].map((n) => addDays(start, n))
  const has = days.some((d) => s.mealPlan[d]?.length)
  const by = new Map(s.meals.map((m) => [m.id, m]))
  const week = () => act('food', L('جدول جديد من وجباتك', 'New plan from your meals'), (st) => ({ mealPlan: { ...st.mealPlan, ...planWeek(st.meals, st.kcalGoal, st.mealsPerDay, start) } }))
  const put = (d: string, text: string, f: (l: Planned[]) => Planned[]) => act('food', text, (st) => ({ mealPlan: { ...st.mealPlan, [d]: f(st.mealPlan[d] ?? []) } }))
  const redo = (d: string) => {
    const used = new Map<string, number>()
    for (const o of days) for (const p of s.mealPlan[o] ?? []) used.set(p.mealId, (used.get(p.mealId) ?? 0) + (o === d ? 1.5 : 0.4))
    put(d, L('تغيّر اليوم', 'Day changed'), () => planDay(s.meals, s.kcalGoal, s.mealsPerDay, used))
  }
  const toggle = (d: string, p: Planned, m: Meal) => {
    const on = (s.eaten[d] ?? []).some((e) => e.planId === p.id)
    act('food', on ? L('رجعت غير مأكولة', 'Not eaten') : L(`تسجلت ${m.name}`, `${m.name} logged`), (st) => ({ eaten: { ...st.eaten, [d]: on ? st.eaten[d].filter((e) => e.planId !== p.id) : [...(st.eaten[d] ?? []), eat(m, p.id)] } }))
  }
  return (
    <VStack gap={4}>
      <Card><VStack gap={3}>
        <div className="two">
          <Num label={L('هدف السعرات', 'Calorie goal')} value={s.kcalGoal} placeholder={L('اختياري', 'Optional')} status={bad ? L('من 1200 إلى 6000', '1200 to 6000') : undefined}
            onChange={(v) => { const ok = v === null || (v >= 1200 && v <= 6000); setBad(!ok); if (ok) set({ kcalGoal: v }) }} />
          <Selector size="lg" label={L('عدد الوجبات', 'Meals a day')} value={String(s.mealsPerDay)} options={['2', '3', '4', '5']} onChange={(v) => v && set({ mealsPerDay: +v })} />
        </div>
        {s.meals.length ? <Button variant="primary" size="lg" width="100%" icon={<Icon icon={RefreshCw} />} label={has ? L('سوِّ جدول مختلف', 'Make a different plan') : L('سوِّ جدول الأسبوع', 'Make the week plan')} onClick={week} />
          : <Button variant="primary" size="lg" width="100%" label={L('أضف وجباتك أول', 'Add your meals first')} onClick={add} />}
        {s.meals.length > 0 && s.meals.length < s.mealsPerDay * 2 && <Text type="supporting">{L('كل ما زادت وجباتك المحفوظة، زاد التنويع وقرب المجموع من هدفك.', 'More saved meals give more variety and get closer to your goal.')}</Text>}
      </VStack></Card>
      {has && days.map((d) => {
        const list = (s.mealPlan[d] ?? []).filter((p) => by.has(p.mealId))
        const total = list.reduce((n, p) => n + by.get(p.mealId)!.kcal, 0)
        return <Card key={d}><VStack gap={2}>
          <HStack justify="between" align="center">
            <VStack gap={0}><Heading level={3}>{d === start ? L('اليوم', 'Today') : dayName(fromKey(d).getDay())} <Text type="supporting"><span className="num">{shortDate(d)}</span></Text></Heading>
              <Text type="supporting"><span className="num">{fmt(total)}</span> {L('سعرة', 'kcal')}{s.kcalGoal ? <> · {total >= s.kcalGoal ? L('أعلى بـ', 'over by') : L('أقل بـ', 'under by')} <span className="num">{fmt(Math.abs(total - s.kcalGoal))}</span></> : ''}</Text></VStack>
            <IconButton variant="ghost" label={L('غيّر اليوم كامل', 'Change the day')} icon={<Icon icon={RefreshCw} />} onClick={() => redo(d)} />
          </HStack>
          <div className="rows">{list.map((p) => {
            const m = by.get(p.mealId)!
            const on = (s.eaten[d] ?? []).some((e) => e.planId === p.id)
            return <HStack key={p.id} align="center" gap={3} paddingBlock={2}>
              {d === start && <IconButton variant={on ? 'primary' : 'secondary'} label={on ? L('أكلتها', 'Eaten') : L('سجّل أني أكلتها', 'Mark as eaten')} aria-pressed={on} icon={<Icon icon={Check} />} onClick={() => toggle(d, p, m)} />}
              <VStack gap={0} style={{ flex: 1, minWidth: 0 }}><Text type="supporting">{slotName(p.slot)}</Text><Text weight="semibold">{m.name}</Text><Text type="supporting"><span className="num">{fmt(m.kcal)}</span> {L('سعرة', 'kcal')}</Text></VStack>
              {!on && <Button size="sm" label={L('بدّل', 'Swap')} isDisabled={s.meals.length < 2} onClick={() => put(d, L('تبدلت الوجبة', 'Meal swapped'), (l) => l.map((o) => (o.id === p.id ? { ...o, mealId: swapMeal(s.meals, p, l) } : o)))} />}
              {!on && <IconButton size="sm" variant="ghost" label={L('احذف من الجدول', 'Remove')} icon={<Icon icon={Trash2} />} onClick={() => put(d, L('انحذفت من الجدول', 'Removed'), (l) => l.filter((o) => o.id !== p.id))} />}
            </HStack>
          })}</div>
        </VStack></Card>
      })}
    </VStack>
  )
}

export function Food() {
  useStore()
  const [view, setView] = useState('diary')
  const [form, setForm] = useState<{ meal: Meal | null } | null>(null)
  return (
    <VStack gap={5}>
      <HStack justify="between" align="center"><Heading level={1}>{L('الأكل', 'Food')}</Heading>
        <IconButton variant="ghost" label={L('تراجع', 'Undo')} isDisabled={!canUndo('food')} icon={<Icon icon={Undo2} />} onClick={() => undo('food')} /></HStack>
      <SegmentedControl layout="fill" size="lg" label={L('الأكل', 'Food')} value={view} onChange={setView}>
        <SegmentedControlItem value="diary" label={L('اليوم', 'Today')} /><SegmentedControlItem value="plan" label={L('الجدول', 'Plan')} /><SegmentedControlItem value="meals" label={L('وجباتي', 'My meals')} />
      </SegmentedControl>
      {view === 'diary' && <Diary add={() => setForm({ meal: null })} />}
      {view === 'plan' && <Schedule add={() => setForm({ meal: null })} />}
      {view === 'meals' && <Meals edit={(meal) => setForm({ meal })} />}
      {form && <MealForm key={form.meal?.id ?? 'new'} meal={form.meal} close={() => setForm(null)} />}
    </VStack>
  )
}
