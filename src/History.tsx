import { Card } from '@astryxdesign/core/Card'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { byId } from './catalog'
import { addDays, dayKey, fromKey, keyOf, type SetLog } from './logic'
import { best, bestOne, oneRep, real } from './coach'
import { useStore } from './store'
import { BodyCard, CoachCard, Line, MuscleCard, YearCard } from './Tools'
import { dayName, exName, fmt, L, shortDate } from './ui'
import { setsText } from './Workout'

export function History() {
  const s = useStore()
  const [open, setOpen] = useState<string | null>(null)
  const today = dayKey()
  const days = [0, 1, 2, 3, 4, 5, 6].map((n) => addDays(today, -n))
  const names = new Map(Object.values(s.plan).flatMap((d) => d.items).filter((i) => i.name).map((i) => [`custom:${i.name!.trim().toLowerCase()}`, i.name!]))
  const lifts = new Map<string, { date: string; sets: SetLog[] }[]>()
  for (const date of Object.keys(s.logs).sort()) for (const l of s.logs[date]) {
    if (!real(l)) continue
    const list = lifts.get(l.key) ?? lifts.set(l.key, []).get(l.key)!
    if (list.at(-1)?.date !== date) list.push({ date, sets: [] })
    list.at(-1)!.sets.push(l)
  }
  const sorted = [...lifts].sort((a, b) => b[1].at(-1)!.date.localeCompare(a[1].at(-1)!.date))
  const helped = new Set(Object.values(s.plan).flatMap((d) => d.items).filter((i) => i.assist).map((i) => keyOf(i)))
  const sets7 = days.reduce((n, d) => n + (s.logs[d]?.length ?? 0), 0)
  const kg7 = days.reduce((n, d) => n + (s.logs[d] ?? []).filter(real).reduce((k, l) => k + l.w * l.r, 0), 0)
  return (
    <VStack gap={5}>
      <Heading level={1}>{L('التقدم', 'Progress')}</Heading>
      <Card><VStack gap={3}><Heading level={3}>{L('آخر 7 أيام', 'Last 7 days')}</Heading>
        <div className="three">
          {[[days.filter((d) => s.logs[d]?.length).length, L('أيام تمرين', 'workouts')], [sets7, L('مجموعة', 'sets')], [Math.round(kg7), L('كجم مرفوعة', 'kg lifted')]].map(([n, t]) => <VStack key={t} gap={0}><span className="figure"><b className="dot">{fmt(n as number)}</b></span><Text type="supporting">{t}</Text></VStack>)}
        </div></VStack></Card>
      <CoachCard />
      <MuscleCard />
      <YearCard />
      <BodyCard />
      <Card><VStack gap={3}><Heading level={3}>{L('الماء والسعرات', 'Water and calories')}</Heading><div className="rows">{days.map((d) => {
        const ml = (s.water[d] ?? []).reduce((n, w) => n + w.ml, 0)
        const kcal = (s.eaten[d] ?? []).reduce((n, e) => n + e.kcal, 0)
        return <VStack key={d} gap={1} paddingBlock={2}>
          <HStack justify="between"><Text>{d === today ? L('اليوم', 'Today') : dayName(fromKey(d).getDay())}</Text><Text type="supporting"><span className="num">{fmt(ml)}</span> {L('مل', 'ml')} · <span className="num">{fmt(kcal)}</span> {L('سعرة', 'kcal')}</Text></HStack>
          <ProgressBar label={L('الماء', 'Water')} isLabelHidden value={Math.min(ml, s.waterGoal)} max={s.waterGoal} variant={ml >= s.waterGoal ? 'success' : 'accent'} />
        </VStack>
      })}</div></VStack></Card>
      <Card><VStack gap={2}><Heading level={3}>{L('سجل التمارين', 'Exercise history')}</Heading>
        {sorted.length ? <div className="rows">{sorted.map(([key, list]) => {
          return <VStack key={key} gap={1} paddingBlock={2}>
            <HStack justify="between" align="center" gap={2}>
              <VStack gap={0}><Text weight="semibold">{byId.has(key) ? exName({ ex: key }) : names.get(key) ?? key.replace('custom:', '')}</Text>
                <Text type="supporting">{(() => { const [b, one] = [best(s.logs, key, helped.has(key)), helped.has(key) ? null : bestOne(s.logs, key)]; return b ? <>{helped.has(key) ? L('أقل مساعدة', 'Least help') : L('الرقم القياسي', 'Record')} <span className="num">{fmt(b.w)}×{b.r}</span>{one ? <> · {L('أقصى تقديري', 'Est. max')} <span className="num">{fmt(Math.round(one))}</span> {L('كجم', 'kg')}</> : ''}</> : <span className="num">{setsText(list.at(-1)!.sets)}</span> })()}</Text></VStack>
              <div style={{ flex: "none" }}><Button size="sm" label={open === key ? L('إخفاء', 'Hide') : L('السجل', 'Log')} onClick={() => setOpen(open === key ? null : key)} /></div>
            </HStack>
            {open === key && !helped.has(key) && (() => { const pts = list.map((x) => ({ date: x.date, v: Math.max(0, ...x.sets.map((l) => oneRep(l) ?? 0)) })).filter((p) => p.v > 0); return pts.length > 1 ? <Line points={pts} unit={L('كجم أقصى تقديري', 'kg est. max')} name={L('القوة التقديرية', 'Estimated strength')} /> : null })()}
            {open === key && list.slice(-12).reverse().map((x) => <Text key={x.date} type="supporting"><span className="num">{shortDate(x.date)}</span>: <span className="num" dir="ltr">{setsText(x.sets)}</span></Text>)}
          </VStack>
        })}</div> : <EmptyState title={L('ما فيه سجل للحين', 'Nothing here yet')} description={L('سجّل أول مجموعة من تبويب اليوم.', 'Save your first set in the Today tab.')} />}
      </VStack></Card>
    </VStack>
  )
}
