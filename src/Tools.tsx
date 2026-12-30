import { useEffect, useMemo, useRef, useState } from 'react'
import createBodyHighlighter, { type BodyHighlighterInstance } from 'body-highlighter'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { VStack } from '@astryxdesign/core/VStack'
import { byId, catalog } from './catalog'
import { alternatives, best, lastWorked, muscleSets, plates, real, record, streak, year, type Load } from './coach'
import { addDays, dayKey, type PlanItem } from './logic'
import { act, get, set, useStore, type State } from './store'
import { dayName, exName, fmt, L, Num, Sheet, shortDate } from './ui'

export const muscleName = new Map(catalog.flatMap((x) => x.m.map((m) => [m[1], m[0]] as const)))
const of = (key: string) => byId.get(key)?.m ?? byId.get(renamed(key) ?? '')?.m
/** An exercise with a name of its own still has the muscles of its movement. */
const renamed = (key: string) => key.startsWith('custom:') ? Object.values(get().plan).flatMap((d) => d.items).find((i) => i.ex && i.name && `custom:${i.name.trim().toLowerCase()}` === key)?.ex : undefined
const week = (from = 0) => [0, 1, 2, 3, 4, 5, 6].map((n) => addDays(dayKey(), -n - from))

export function PlateSheet({ weight, close }: { weight: number; close: () => void }) {
  const { bar } = useStore()
  const p = plates(weight, bar.kg, bar.load, bar.owned)
  const put = (b: Partial<State['bar']>) => set({ bar: { ...get().bar, ...b } })
  return (
    <Sheet open close={close} title={L('حاسبة الأقراص', 'Plate calculator')}>
      <SegmentedControl layout="fill" label={L('كيف تكتب وزنك؟', 'How do you write the weight?')} value={bar.load} onChange={(v) => put({ load: v as Load })}>
        <SegmentedControlItem value="total" label={L('مع البار', 'With the bar')} /><SegmentedControlItem value="plates" label={L('أقراص فقط', 'Plates only')} /><SegmentedControlItem value="side" label={L('كل جهة', 'One side')} />
      </SegmentedControl>
      {p ? <>
        <div className="barbell" role="img" aria-label={p.list.map(fmt).join(' + ') || L('بدون أقراص', 'No plates')}><i />{p.list.map((n, i) => <b key={i} style={{ height: `${38 + Math.min(25, n) * 2.6}px` }}>{fmt(n)}</b>)}<u /></div>
        <Text weight="semibold">{p.list.length ? <>{L('كل جهة', 'Each side')}: <span className="num">{p.list.map(fmt).join(' + ')}</span></> : L('البار لوحده، بدون أقراص', 'Just the bar, no plates')}</Text>
        <Text type="supporting">{L('المجموع مع البار', 'Total with the bar')} <span className="num">{fmt(p.total)}</span> {L('كجم', 'kg')}{p.left > 0 && <> · {L('باقي ما يتركب بأقراصك:', 'Your plates cannot make:')} <span className="num">{fmt(p.left)}</span> {L('كجم لكل جهة', 'kg each side')}</>}</Text>
      </> : <Text>{L(`${fmt(weight)} كجم أقل من وزن البار (${fmt(bar.kg)}). غالباً تكتب وزن الأقراص بدون البار، اختر «أقراص فقط» أو «كل جهة».`, `${fmt(weight)} kg is less than the bar (${fmt(bar.kg)}). You probably write the plates without the bar: choose “Plates only” or “One side”.`)}</Text>}
      <VStack gap={2}><Text type="label">{L('وزن البار (كجم)', 'Bar (kg)')}</Text><HStack gap={2} wrap="wrap">{[20, 15, 10, 7.5].map((n) => <Token key={n} size="lg" color={bar.kg === n ? 'green' : 'default'} label={String(n)} onClick={() => put({ kg: n })} />)}</HStack></VStack>
      <VStack gap={2}><Text type="label">{L('الأقراص الموجودة عندك', 'Plates you have')}</Text><HStack gap={2} wrap="wrap">{[25, 20, 15, 10, 5, 2.5, 1.25, 1, 0.5].map((n) => <Token key={n} size="lg" color={bar.owned.includes(n) ? 'green' : 'default'} label={String(n)} onClick={() => put({ owned: bar.owned.includes(n) ? bar.owned.filter((o) => o !== n) : [...bar.owned, n] })} />)}</HStack></VStack>
    </Sheet>
  )
}

/** For today only. The plan stays as it is. */
export function SwapSheet({ item, now, close }: { item: PlanItem; now?: string; close: () => void }) {
  const { logs } = useStore()
  const day = dayKey()
  const x = byId.get(item.ex!)!
  const list = useMemo(() => alternatives(catalog, x), [x])
  const pick = (ex?: string) => {
    act('gym', ex ? L('تبدّل التمرين لليوم', 'Swapped for today') : L('رجع التمرين الأصلي', 'Original exercise is back'), (s) => {
      const { [item.uid]: _, ...rest } = s.swaps[day] ?? {}
      return { swaps: { [day]: ex ? { ...rest, [item.uid]: ex } : rest } }
    })
    close()
  }
  return (
    <Sheet open close={close} title={L('بديل لنفس العضلة', 'Same muscle, other exercise')}>
      <Text type="supporting">{L('لليوم فقط، وجدولك ما يتغير.', 'For today only. Your plan does not change.')}</Text>
      {now && <Button label={L(`ارجع إلى ${exName(item)}`, `Back to ${exName(item)}`)} onClick={() => pick()} />}
      <div className="rows">{list.filter((o) => o.id !== now).map((o) => { const b = best(logs, o.id); return (
        <button key={o.id} className="row" onClick={() => pick(o.id)}><span className="badge">3D</span><span><Text weight="semibold">{L(o.ar, o.en)}</Text><Text type="supporting">{o.m.slice(0, 2).map((m) => L(m[0], m[1])).join('، ')}{b && <> · {L('أفضل', 'best')} <span className="num">{fmt(b.w)}×{b.r}</span></>}</Text></span></button>) })}</div>
    </Sheet>
  )
}

/* The body drawing is body-highlighter (MIT). */
const PART: Record<string, string> = { Chest: 'chest', Core: 'abs', Obliques: 'obliques', Biceps: 'biceps', Triceps: 'triceps', Forearms: 'forearm', 'Front Delts': 'front-deltoids', 'Side Delts': 'front-deltoids', 'Rear Delts': 'back-deltoids', Traps: 'trapezius', 'Upper Back': 'upper-back', Lats: 'upper-back', 'Lower Back': 'lower-back', Glutes: 'gluteal', Hamstrings: 'hamstring', Quads: 'quadriceps', Calves: 'calves', Abductors: 'abductors', Adductors: 'adductor', Neck: 'neck' }
const MAIN = ['Chest', 'Lats', 'Upper Back', 'Front Delts', 'Side Delts', 'Rear Delts', 'Biceps', 'Triceps', 'Core', 'Quads', 'Hamstrings', 'Glutes', 'Calves']

function Body({ levels }: { levels: Map<string, number> }) {
  const box = useRef<HTMLDivElement>(null)
  const made = useRef<BodyHighlighterInstance[]>([])
  const data = [...levels].filter(([, n]) => n > 0).map(([muscle, n]) => ({ name: muscle, muscles: [muscle], frequency: n }))
  const id = JSON.stringify(data)
  useEffect(() => {
    made.current = (['anterior', 'posterior'] as const).map((type) => createBodyHighlighter({ container: box.current, type, data, bodyColor: 'var(--map-0)', highlightedColors: ['var(--map-1)', 'var(--map-2)', 'var(--map-3)', 'var(--map-4)'], style: { flex: '1', minWidth: '0' }, svgStyle: { width: '100%' } }))
    return () => made.current.forEach((m) => m.destroy())
  }, [id])
  return <div ref={box} className="body" aria-hidden="true" />
}

export function MuscleCard() {
  const s = useStore()
  const [mode, setMode] = useState('week')
  const sets = muscleSets(s.logs, of, week())
  const hours = lastWorked(s.logs, of, Date.now())
  const levels = new Map<string, number>()
  const level = (m: string) => {
    if (mode === 'week') { const n = sets.get(m) ?? 0; return n <= 0 ? 0 : n < 4 ? 1 : n < 8 ? 2 : n < 12 ? 3 : 4 }
    const h = hours.get(m) ?? Infinity
    return h < 24 ? 4 : h < 48 ? 3 : h < 72 ? 1 : 0
  }
  for (const [m, part] of Object.entries(PART)) levels.set(part, Math.max(levels.get(part) ?? 0, level(m)))
  const name = (m: string) => L(muscleName.get(m) ?? m, m)
  const missed = MAIN.filter((m) => (sets.get(m) ?? 0) < 1)
  const tired = MAIN.filter((m) => (hours.get(m) ?? Infinity) < 48)
  const rows = [...sets].filter(([, n]) => n >= 0.5).sort((a, b) => b[1] - a[1])
  return (
    <Card><VStack gap={4}>
      <Heading level={3}>{L('خريطة العضلات', 'Muscle map')}</Heading>
      <SegmentedControl layout="fill" label={L('العرض', 'View')} value={mode} onChange={setMode}><SegmentedControlItem value="week" label={L('شغل 7 أيام', 'Work in 7 days')} /><SegmentedControlItem value="rest" label={L('الاستشفاء', 'Recovery')} /></SegmentedControl>
      <Body levels={levels} />
      <div className="scale">{(mode === 'week' ? [['0', L('ما اشتغلت', 'none')], ['1', '1–3'], ['2', '4–7'], ['3', '8–11'], ['4', '12+']] : [['0', L('جاهزة', 'ready')], ['1', L('2–3 أيام', '2–3 days')], ['3', L('أمس', '1 day ago')], ['4', L('أقل من يوم', 'under a day')]]).map(([n, t]) => <span key={n}><i style={{ background: `var(--map-${n})` }} />{t}</span>)}{mode === 'week' && <span>{L('مجموعة', 'sets')}</span>}</div>
      {mode === 'week'
        ? <Text>{missed.length === MAIN.length ? L('سجّل تمارينك وتتلوّن الخريطة.', 'Log your sets and the map fills in.') : missed.length ? <><b>{L('ما اشتغلت هذا الأسبوع', 'Not trained this week')}:</b> {missed.map(name).join('، ')}</> : L('كل العضلات الأساسية اشتغلت هذا الأسبوع.', 'Every main muscle got work this week.')}</Text>
        : <Text>{tired.length ? <><b>{L('اشتغلت آخر يومين', 'Worked in the last two days')}:</b> {tired.map(name).join('، ')}</> : L('كل العضلات مرتاحة أكثر من يومين.', 'Every muscle has had over two days of rest.')}</Text>}
      {mode === 'week' && rows.length > 0 && <details><summary>{L('عدد المجموعات لكل عضلة', 'Sets for each muscle')}</summary>{rows.map(([m, n]) => <HStack key={m} justify="between"><Text>{name(m)}</Text><Text><span className="num">{fmt(Math.round(n * 10) / 10)}</span></Text></HStack>)}</details>}
    </VStack></Card>
  )
}

export function YearCard() {
  const { logs } = useStore()
  const box = useRef<HTMLDivElement>(null)
  const [pick, setPick] = useState<string | null>(null)
  const weeks = useMemo(() => year(dayKey()), [])
  useEffect(() => { const b = box.current; if (b) b.scrollLeft = b.scrollWidth }, [])
  const n = (d: string) => logs[d]?.length ?? 0
  const total = weeks.flat().filter((d) => d && n(d)).length
  return (
    <Card><VStack gap={3}>
      <Heading level={3}>{L('سنة من الالتزام', 'A year of training')}</Heading>
      <HStack gap={5}><span className="figure"><b className="dot">{total}</b> {L('يوم تمرين', 'workout days')}</span><span className="figure"><b className="dot">{streak(logs, dayKey())}</b> {L('أسبوع متواصل', 'weeks in a row')}</span></HStack>
      <div className="year" dir="ltr" ref={box}>{weeks.map((w, i) => <div key={i}><small>{w[0] && +w[0].slice(8) <= 7 ? w[0].slice(5, 7) : ''}</small>{w.map((d, k) => d ? <button key={k} aria-label={`${d}: ${n(d)}`} aria-pressed={pick === d} onClick={() => setPick(d)} style={{ background: `var(--map-${n(d) === 0 ? 0 : n(d) < 8 ? 1 : n(d) < 14 ? 2 : n(d) < 20 ? 3 : 4})` }} /> : <span key={k} />)}</div>)}</div>
      <Text type="supporting">{pick ? <><span className="num">{shortDate(pick)}</span>: <span className="num">{n(pick)}</span> {L('مجموعة', 'sets')}</> : L('اضغط أي يوم لتشوف عدد مجموعاته.', 'Tap a day to see its sets.')}</Text>
    </VStack></Card>
  )
}

/** One line over time, with its last value written at the end. Drag or tap to read any point. */
export function Line({ points, goal, unit, name }: { points: { date: string; v: number }[]; goal?: number | null; unit: string; name: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(320)
  const [at, setAt] = useState<number | null>(null)
  useEffect(() => { const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); ro.observe(box.current!); return () => ro.disconnect() }, [])
  const H = 150, X0 = 34, X1 = w - 12, Y0 = 14, Y1 = H - 24
  const values = [...points.map((p) => p.v), ...(goal ? [goal] : [])]
  let [lo, hi] = [Math.min(...values), Math.max(...values)]
  const pad = Math.max(1, (hi - lo) * 0.15); lo = Math.max(0, lo - pad); hi += pad
  const t0 = Date.parse(points[0].date), t1 = Math.max(t0 + 1, Date.parse(points.at(-1)!.date))
  const x = (d: string) => points.length === 1 ? (X0 + X1) / 2 : X0 + ((Date.parse(d) - t0) / (t1 - t0)) * (X1 - X0)
  const y = (v: number) => Y1 - ((v - lo) / (hi - lo)) * (Y1 - Y0)
  const near = (e: React.PointerEvent) => { const px = e.clientX - box.current!.getBoundingClientRect().left; setAt(points.reduce((b, p, i) => (Math.abs(x(p.date) - px) < Math.abs(x(points[b].date) - px) ? i : b), 0)) }
  const p = points[at ?? points.length - 1]
  return (
    <VStack gap={1}>
      <Text><b><span className="num">{fmt(Math.round(p.v * 10) / 10)}</span> {unit}</b> <Text type="supporting"><span className="num">{p.date.split('-').reverse().join('/')}</span></Text></Text>
      <div ref={box} className="line" dir="ltr" onPointerDown={near} onPointerMove={(e) => (e.pointerType === 'mouse' || e.buttons) && near(e)} onPointerLeave={() => setAt(null)}>
        <svg width={w} height={H} role="img" aria-label={`${name}: ${points.map((o) => `${o.date} ${fmt(Math.round(o.v * 10) / 10)}`).join(', ')}`}>
          {[lo + (hi - lo) * 0.1, (lo + hi) / 2, hi - (hi - lo) * 0.1].map((v) => <g key={v}><line x1={X0} x2={X1} y1={y(v)} y2={y(v)} className="grid" /><text x={X0 - 6} y={y(v) + 4} textAnchor="end">{Math.round(v)}</text></g>)}
          {goal && <g><line x1={X0} x2={X1} y1={y(goal)} y2={y(goal)} className="goal" /><text x={X1} y={y(goal) - 5} textAnchor="end">{L('الهدف', 'Goal')} {fmt(goal)}</text></g>}
          <path d={points.map((o, i) => `${i ? 'L' : 'M'}${x(o.date).toFixed(1)} ${y(o.v).toFixed(1)}`).join('')} className="path" />
          {at !== null && <line x1={x(p.date)} x2={x(p.date)} y1={Y0} y2={Y1} className="grid" />}
          <circle cx={x(p.date)} cy={y(p.v)} r="5" className="mark" />
          <text x={X0} y={H - 6}>{shortDate(points[0].date)}</text>{points.length > 1 && <text x={X1} y={H - 6} textAnchor="end">{shortDate(points.at(-1)!.date)}</text>}
        </svg>
      </div>
    </VStack>
  )
}

export function BodyCard() {
  const s = useStore()
  const day = dayKey()
  const [v, setV] = useState<number | null>(s.body[day] ?? null)
  const ok = v !== null && v >= 25 && v <= 350
  const points = Object.keys(s.body).sort().map((date) => ({ date, v: s.body[date] }))
  const [now, first] = [points.at(-1)?.v, points[0]?.v]
  const left = now && s.bodyGoal ? Math.round((now - s.bodyGoal) * 10) / 10 : null
  return (
    <Card><VStack gap={3}>
      <Heading level={3}>{L('وزن الجسم', 'Body weight')}</Heading>
      {points.length > 0 && <Line points={points} goal={s.bodyGoal} unit={L('كجم', 'kg')} name={L('وزن الجسم', 'Body weight')} />}
      {points.length > 1 && <Text type="supporting">{L('منذ البداية', 'Since the start')} <span className="num">{now! - first! > 0 ? '+' : ''}{fmt(Math.round((now! - first!) * 10) / 10)}</span> {L('كجم', 'kg')}{left !== null && <> · {left === 0 ? L('وصلت هدفك', 'Goal reached') : <>{L('باقي على هدفك', 'to your goal')} <span className="num">{fmt(Math.abs(left))}</span> {L('كجم', 'kg')}</>}</>}</Text>}
      <div className="two">
        <Num label={L('وزنك اليوم (كجم)', 'Today (kg)')} value={v} onChange={setV} />
        <Num label={L('هدفك (اختياري)', 'Goal (optional)')} value={s.bodyGoal} onChange={(g) => (g === null || (g >= 30 && g <= 350)) && set({ bodyGoal: g })} />
      </div>
      <Button width="100%" isDisabled={!ok || s.body[day] === v} label={s.body[day] ? L('حدّث وزن اليوم', 'Update today') : L('سجّل الوزن', 'Save weight')} onClick={() => act('gym', L('تسجل الوزن', 'Weight saved'), (st) => ({ body: { ...st.body, [day]: v! } }))} />
    </VStack></Card>
  )
}

/** The free coach: plain rules over the person's own numbers, and a report to paste into any chat. */
export function CoachCard() {
  const s = useStore()
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null)
  const now = week(), before = week(7)
  const days = now.filter((d) => s.logs[d]?.length).length
  const wanted = Object.values(s.plan).filter((d) => d.items.length).length
  const items = Object.values(s.plan).flatMap((d) => d.items)
  const kg = (l: string[]) => l.reduce((n, d) => n + (s.logs[d] ?? []).filter(real).reduce((k, o) => k + o.w * o.r, 0), 0)
  const records = now.flatMap((d) => (s.logs[d] ?? []).filter((l) => { const upto = Object.fromEntries(Object.entries(s.logs).filter(([k]) => k <= d).map(([k, v]) => [k, k === d ? v.slice(0, v.indexOf(l) + 1) : v])); return record(upto, l, items.find((i) => i.uid === l.uid)?.assist) }))
  const sets = muscleSets(s.logs, of, now)
  const missed = MAIN.filter((m) => (sets.get(m) ?? 0) < 1)
  const ate = now.filter((d) => s.eaten[d]?.length), drank = now.filter((d) => s.water[d]?.length)
  const avg = (l: string[], f: (d: string) => number) => (l.length ? Math.round(l.reduce((n, d) => n + f(d), 0) / l.length) : 0)
  const kcal = avg(ate, (d) => s.eaten[d].reduce((n, e) => n + e.kcal, 0)), protein = avg(ate, (d) => s.eaten[d].reduce((n, e) => n + (e.protein ?? 0), 0)), ml = avg(drank, (d) => s.water[d].reduce((n, w) => n + w.ml, 0))
  const [a, b] = [kg(now), kg(before)]
  const name = (m: string) => L(muscleName.get(m) ?? m, m)
  const says: string[] = []
  if (!days) says.push(L('ما فيه تمارين مسجلة آخر 7 أيام. ابدأ بتمرين اليوم.', 'No sets in the last 7 days. Start with today’s workout.'))
  else {
    says.push(wanted ? L(`تمرنت ${days} من ${wanted} أيام في جدولك.`, `You trained ${days} of the ${wanted} days in your plan.`) : L(`تمرنت ${days} أيام.`, `You trained ${days} days.`))
    if (records.length) says.push(L(`كسرت ${records.length} رقم قياسي.`, `${records.length} new records.`))
    if (b > 0) says.push(a >= b ? L(`رفعت ${Math.round((a / b - 1) * 100)}% أكثر من الأسبوع اللي قبله.`, `You lifted ${Math.round((a / b - 1) * 100)}% more than the week before.`) : L(`رفعت ${Math.round((1 - a / b) * 100)}% أقل من الأسبوع اللي قبله.`, `You lifted ${Math.round((1 - a / b) * 100)}% less than the week before.`))
    if (missed.length && missed.length < MAIN.length) says.push(L(`عضلات ما أخذت شغل: ${missed.slice(0, 4).map(name).join('، ')}.`, `Muscles without work: ${missed.slice(0, 4).map(name).join(', ')}.`))
  }
  if (ate.length) says.push(L(`متوسط أكلك ${fmt(kcal)} سعرة و${protein} جم بروتين${s.kcalGoal ? `، وهدفك ${fmt(s.kcalGoal)}` : ''}.`, `You ate ${fmt(kcal)} kcal and ${protein} g protein a day${s.kcalGoal ? `; your goal is ${fmt(s.kcalGoal)}` : ''}.`))
  if (drank.length) says.push(ml >= s.waterGoal ? L('وصلت هدف الماء في المتوسط.', 'On average you reached your water goal.') : L(`متوسط الماء ${fmt(ml)} مل، ينقصك ${fmt(s.waterGoal - ml)} عن هدفك.`, `Water averaged ${fmt(ml)} ml, ${fmt(s.waterGoal - ml)} under your goal.`))
  const report = () => [L('هذا تقرير أسبوعي من تطبيق تمريني. حلله لي واقترح تعديلات محددة على الجدول والأوزان.', 'This is a week from my workout app. Analyse it and suggest specific changes to the plan and the weights.'), ...says, '',
    ...now.slice().reverse().filter((d) => s.logs[d]?.length).flatMap((d) => [`${d}`, ...[...new Set(s.logs[d].map((l) => l.key))].map((k) => `- ${byId.get(k)?.en ?? k.replace('custom:', '')}: ${s.logs[d].filter((l) => l.key === k).map((l) => `${l.w}kg×${l.r}${l.rir != null ? ` RIR${l.rir}` : ''}${l.k ? ` (${l.k})` : ''}`).join(', ')}`)]), '',
    L('الجدول', 'Plan') + ':', ...[0, 1, 2, 3, 4, 5, 6].filter((d) => s.plan[d].items.length).map((d) => `${dayName(d)}: ${s.plan[d].items.map((i) => `${byId.get(i.ex ?? '')?.en ?? i.name} ${i.sets}×${i.reps}`).join(', ')}`)].join('\n')
  return (
    <Card><VStack gap={3}>
      <Heading level={3}>{L('مدربك هذا الأسبوع', 'Your coach this week')}</Heading>
      <ul className="says">{says.map((t) => <li key={t}>{t}</li>)}</ul>
      <Button width="100%" label={copied === 'yes' ? L('انتسخ، الصقه في محادثة Claude', 'Copied. Paste it into a chat with Claude') : L('انسخ تقرير أسبوعي لـ Claude', 'Copy a weekly report for Claude')} onClick={() => navigator.clipboard.writeText(report()).then(() => setCopied('yes'), () => setCopied('no'))} />
      {copied === 'no' && <Text type="supporting">{L('الجوال ما سمح بالنسخ. حاول مرة ثانية.', 'The phone did not allow copying. Try again.')}</Text>}
    </VStack></Card>
  )
}
