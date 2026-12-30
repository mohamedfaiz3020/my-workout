import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { Check, Trash2, Undo2 } from 'lucide-react'
import { dayKey, uid } from './logic'
import { byId } from './catalog'
import { Figure } from './Stage'
import { counted } from './coach'
import { act, get, useStore } from './store'
import { dayName, exName, fmt, L } from './ui'
import { Workout } from './Workout'
import { Templates } from './Plan'
import { WhoopCard } from './Whoop'

export function Week({ value, onChange }: { value: number; onChange: (d: number) => void }) {
  const s = useStore()
  const now = new Date().getDay()
  const logs = s.logs[dayKey()] ?? []
  return (
    <div className="week" role="group" aria-label={L('أيام الأسبوع', 'Days of the week')}>
      {[0, 1, 2, 3, 4, 5, 6].map((d) => {
        const items = s.plan[d].items
        const done = items.length > 0 && items.every((i) => logs.filter((l) => l.uid === i.uid && counted(l)).length >= i.sets)
        return <button key={d} className={`day ${items.length ? 'has' : ''} ${done ? 'done' : ''}`} aria-pressed={value === d} onClick={() => onChange(d)}>
          <span>{dayName(d, true)}</span><b>{d === now ? L('اليوم', 'Today') : items.length || '–'}</b><i />
        </button>
      })}
    </div>
  )
}

export function WaterCard() {
  const s = useStore()
  const [list, setList] = useState(false)
  const day = dayKey()
  const mine = s.water[day] ?? []
  const total = mine.reduce((n, w) => n + w.ml, 0)
  const add = (ml: number) => act('water', `+${ml} ${L('مل ماء', 'ml of water')}`, (st) => ({ water: { ...st.water, [day]: [...(st.water[day] ?? []), { id: uid(), ml, t: Date.now() }] } }))
  const drop = (id?: string) => {
    const at = get().water[day] ?? []
    const gone = id ?? at.at(-1)?.id
    if (gone) act('water', L('انحذفت آخر علبة', 'Water removed'), (st) => ({ water: { ...st.water, [day]: st.water[day].filter((w) => w.id !== gone) } }))
  }
  return (
    <Card>
      <VStack gap={3}>
        <HStack justify="between" align="center"><Heading level={3}>{L('الماء', 'Water')}</Heading><Text type="supporting"><span className="num">{mine.length}</span> {L('علبة اليوم', 'today')}</Text></HStack>
        <HStack justify="between" align="end" gap={3}>
          <span className="figure"><b className="dot">{fmt(total / 1000)}</b> / {fmt(s.waterGoal / 1000)} {L('لتر', 'L')}</span>
          <span className="bottles" aria-hidden="true">{Array.from({ length: Math.min(12, Math.max(1, Math.ceil(s.waterGoal / s.cup))) }, (_, i, n = Math.min(12, Math.max(1, Math.ceil(s.waterGoal / s.cup)))) => <i key={i} style={{ '--fill': `${Math.min(1, Math.max(0, (total / s.waterGoal) * n - i)) * 100}%` } as React.CSSProperties} />)}</span>
        </HStack>
        <Button variant="primary" size="lg" width="100%" label={L(`+ علبة ${s.cup} مل`, `+ ${s.cup} ml bottle`)} onClick={() => add(s.cup)} />
        <HStack gap={2}>
          <Button width="100%" isDisabled={!mine.length} icon={<Icon icon={Undo2} />} label={L('تراجع عن علبة', 'Take one back')} onClick={() => drop()} />
          <Button width="100%" isDisabled={!mine.length} label={list ? L('إخفاء السجل', 'Hide log') : L('سجل اليوم', 'Today’s log')} onClick={() => setList(!list)} />
        </HStack>
        {list && <div className="rows">{mine.map((w) => (
          <HStack key={w.id} justify="between" align="center">
            <Text><span className="num">{w.ml}</span> {L('مل', 'ml')} · <span className="num">{new Date(w.t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span></Text>
            <IconButton variant="ghost" label={L('احذف', 'Delete')} icon={<Icon icon={Trash2} />} onClick={() => drop(w.id)} />
          </HStack>))}</div>}
      </VStack>
    </Card>
  )
}

export function Today({ go }: { go: (tab: string) => void }) {
  const s = useStore()
  const [day, setDay] = useState(new Date().getDay())
  const [open, setOpen] = useState<string | null>(null)
  const plan = s.plan[day]
  const logs = s.logs[dayKey()] ?? []
  const count = (id: string) => logs.filter((l) => l.uid === id && counted(l)).length
  const [need, did] = plan.items.reduce(([n, d], i) => [n + i.sets, d + Math.min(i.sets, count(i.uid))], [0, 0])
  const at = plan.items.findIndex((i) => i.uid === open)
  /** The other exercise of a superset, as long as it still has sets to do. */
  const mate = (n: number) => {
    const first = !!plan.items[n]?.link && !!plan.items[n + 1]
    const other = first ? plan.items[n + 1] : plan.items[n - 1]?.link ? plan.items[n - 1] : undefined
    return other && (first || count(other.uid) < other.sets) ? { name: exName(other), first, go: () => setOpen(other.uid) } : undefined
  }
  const empty = Object.values(s.plan).every((d) => !d.items.length)
  const star = byId.get((plan.items.find((i) => count(i.uid) < i.sets && i.unit !== 'min') ?? plan.items[0])?.ex ?? (empty ? 'barbell-squat' : ''))
  const kcal = (s.eaten[dayKey()] ?? []).reduce((n, e) => n + e.kcal, 0)
  return (
    <VStack gap={5}>
      <Week value={day} onChange={setDay} />
      <section className="hero">
        {star && <Figure x={star} paused={at >= 0} />}
        <div>
          <span>{dayName(day)}</span>
          <h1>{plan.items.length ? (plan.name || dayName(day)).split(' · ')[s.lang === 'ar' ? 0 : (plan.name.includes(' · ') ? 1 : 0)] : empty ? L('ابدأ بجدولك', 'Add your plan') : L('يوم راحة', 'Rest day')}</h1>
          {plan.items.length > 0 && <>
            <span><b className="num">{plan.items.length}</b> {L('تمارين', 'exercises')} · <b className="num">{need}</b> {L('مجموعة', 'sets')}</span>
            <button className="start" onClick={() => setOpen((plan.items.find((i) => count(i.uid) < i.sets) ?? plan.items[0]).uid)}>{did >= need ? L('خلصت اليوم', 'Day done') : did ? L('كمّل التمرين', 'Continue') : L('ابدأ التمرين', 'Start workout')}</button>
          </>}
        </div>
        {plan.items.length > 0 && <div className="dots"><b className="dot">{Math.round((did / need) * 100)}%</b></div>}
      </section>
      {plan.items.length > 0 ? (
        <Card>
          <VStack gap={2}>
            <HStack justify="between" align="center"><Heading level={3}>{L('التمارين', 'Exercises')}</Heading><Text type="supporting"><span className="num">{did} / {need}</span> {L('مجموعة', 'sets')}</Text></HStack>
            <div className="meter" role="progressbar" aria-label={L('مجموعات اليوم', 'Sets today')} aria-valuenow={did} aria-valuemin={0} aria-valuemax={need}><i style={{ width: `${(did / need) * 100}%` }} /></div>
            <div className="rows">
              {plan.items.map((i, n) => {
                const c = count(i.uid)
                return <button key={i.uid} className="row" onClick={() => setOpen(i.uid)}>
                  <span className={`badge ${c >= i.sets ? 'ok' : ''}`}>{c >= i.sets ? <Icon icon={Check} color="inherit" /> : n + 1}</span>
                  <span><Text weight="semibold">{exName(s.swaps[dayKey()]?.[i.uid] ? { ex: s.swaps[dayKey()][i.uid] } : i)}{i.star ? ' ⭐' : ''}</Text><Text type="supporting"><span className="num">{i.unit ? `${i.reps} ${L('دقيقة', 'min')}` : `${i.sets} × ${i.reps || '—'}`}{i.weight ? ` · ${fmt(i.weight)} kg` : ''}</span>{i.link ? L(' · سوبرسِت مع اللي بعده', ' · superset with the next') : ''}{c > 0 && c < i.sets ? <> · {L('سجلت', 'done')} <span className="num">{c}</span></> : ''}</Text></span>
                  <Icon icon={s.lang === 'ar' ? 'chevronLeft' : 'chevronRight'} color="secondary" />
                </button>
              })}
            </div>
          </VStack>
        </Card>
      ) : empty ? (
        <Card><VStack gap={2}><Heading level={3}>{L('اختر جدولك', 'Choose your plan')}</Heading><Text type="supporting">{L('خذ جدول جاهز وعدّل عليه، أو ابنِ جدولك من 684 تمرين.', 'Take a ready plan and change it, or build your own from 684 exercises.')}</Text><Templates /><Button size="lg" width="100%" label={L('أبني جدولي بنفسي', 'Build my own')} onClick={() => go('plan')} /></VStack></Card>
      ) : null}
      <WhoopCard />
      <WaterCard />
      <button className="lime" onClick={() => go('food')}>
        <span>{L('أكل اليوم', 'Food today')}</span>
        <span className="figure"><b className="dot">{fmt(kcal)}</b> {s.kcalGoal ? `/ ${fmt(s.kcalGoal)} ` : ''}{L('سعرة', 'kcal')}</span>
        <span>{L('سجّل وجبة أو شف جدول الوجبات', 'Log a meal or see the meal plan')}</span>
        <em><Icon icon={s.lang === 'ar' ? 'chevronLeft' : 'chevronRight'} color="inherit" /></em>
      </button>
      {at >= 0 && <Workout key={open} item={plan.items[at]} close={() => setOpen(null)} partner={mate(at)} next={plan.items[at + 1] ? () => setOpen(plan.items[at + 1].uid) : undefined} />}
    </VStack>
  )
}
