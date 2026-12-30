import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { Trash2, Trophy, Undo2 } from 'lucide-react'
import { Stage } from './Stage'
import { byId } from './catalog'
import { dayKey, keyOf, uid, type PlanItem, type SetLog } from './logic'
import { advise, counted, record } from './coach'
import { startRest, stopRest, useRest } from './rest'
import { PlateSheet, SwapSheet } from './Tools'
import { act, canUndo, undo, useStore, type State } from './store'
import { exName, fmt, L, Num, shortDate, Snack } from './ui'

/** The last time in the same place of the plan, or else the last time anywhere. */
export function lastSession(logs: State['logs'], key: string, before: string, place?: string): { date: string; sets: SetLog[] } | null {
  for (const date of Object.keys(logs).sort().reverse()) {
    if (date >= before) continue
    const sets = logs[date].filter((s) => s.key === key && (!place || s.uid === place))
    if (sets.length) return { date, sets }
  }
  return place ? lastSession(logs, key, before) : null
}
export const setsText = (sets: SetLog[]) => sets.map((s) => (s.w ? `${fmt(s.w)}×${s.r}` : `${s.r}`)).join(' · ')

export function Workout({ item: planned, close, next, partner }: { item: PlanItem; close: () => void; next?: () => void; partner?: { name: string; go: () => void; first: boolean } }) {
  const s = useStore()
  const today = dayKey()
  const swap = s.swaps[today]?.[planned.uid]
  const item: PlanItem = swap ? { ...planned, ex: swap, name: undefined, targets: undefined, weight: null, assist: undefined } : planned
  return <Logger key={swap ?? 'plan'} item={item} planned={planned} swap={swap} close={close} next={next} partner={partner} />
}

const why = (a: NonNullable<ReturnType<typeof advise>>, assist?: boolean) => ({
  up: assist ? L('كملت كل التكرارات، فنقصت المساعدة شوي.', 'You got every rep, so a little less help.') : L('كملت كل التكرارات آخر مرة، فزدت الوزن.', 'You got every rep last time, so more weight.'),
  reps: L('نفس الوزن، وحاول تزيد تكرار.', 'Same weight, and try for one more rep.'),
  hold: L('كملتها بدون ولا تكرار باقي، فثبّت الوزن مرة ثانية.', 'You got there with nothing left, so hold the weight once more.'),
  deload: L('ثبت مستواك 3 مرات، فخفف 10% وارجع أقوى.', 'No progress three times, so go 10% lighter and build up again.'),
  gap: L(`آخر سجل قبل ${a.days} يوم، فما زدت شيء. ابدأ بوزن مريح.`, `Your last log is ${a.days} days old, so nothing was added. Start comfortably.`),
})[a.why]

function Logger({ item, planned, swap, close, next, partner }: { item: PlanItem; planned: PlanItem; swap?: string; close: () => void; next?: () => void; partner?: { name: string; go: () => void; first: boolean } }) {
  const s = useStore()
  const today = dayKey()
  const [kind, setKind] = useState<'set' | 'warm' | 'drop'>('set')
  const [sheet, setSheet] = useState<'plates' | 'swap' | null>(null)
  const [won, setWon] = useState<string | null>(null)
  const key = keyOf(item)
  const x = item.ex ? byId.get(item.ex) : undefined
  const all = (s.logs[today] ?? []).filter((l) => l.uid === item.uid && l.key === key)
  const done = all.filter(counted)
  const before = lastSession(s.logs, key, today, item.uid)
  const last = before && { ...before, sets: before.sets.filter(counted) }
  const advice = s.auto ? advise(s.logs, item, key, today) : null
  const minutes = item.unit === 'min'
  /** Before every set: the same set of the last time, or else of the plan. */
  const guideAt = (n: number): { w: number; r: number } | undefined => advice?.sets[n] ?? last?.sets[n] ?? item.targets?.[n] ?? done.at(-1) ?? last?.sets.at(-1) ?? item.targets?.at(-1)
  const guide = guideAt(done.length)
  const [w, setW] = useState<number | null>(guide?.w ?? item.weight)
  const [r, setR] = useState<number | null>(guide?.r ?? (Number(item.reps.match(/\d+/)?.[0]) || null))
  const [rir, setRir] = useState<number | null>(null)
  const [error, setError] = useState(false)
  const left = useRest()

  const add = () => {
    if (!r || r < 1 || r > 1000 || (w ?? 0) > 1500) return setError(true)
    setError(false)
    const made: SetLog = { id: uid(), uid: item.uid, key, w: w ?? 0, r: Math.round(r), t: Date.now(), ...(rir != null && kind === 'set' ? { rir } : {}), ...(kind !== 'set' ? { k: kind } : {}) }
    const beat = minutes ? null : record(s.logs, made, item.assist)
    setWon(beat && { weight: L(`أعلى وزن: ${fmt(made.w)} كجم × ${made.r}`, `Best weight: ${fmt(made.w)} kg × ${made.r}`), reps: L(`أكثر تكرارات على ${fmt(made.w)} كجم: ${made.r}`, `Most reps at ${fmt(made.w)} kg: ${made.r}`), one: L(`أعلى قوة تقديرية: ${fmt(made.w)} × ${made.r}`, `Best estimated strength: ${fmt(made.w)} × ${made.r}`) }[beat])
    const text = kind === 'warm' ? L('تسجل الإحماء', 'Warm-up saved') : kind === 'drop' ? L('تسجل الدروب سِت', 'Drop set saved') : L(`تسجلت المجموعة ${done.length + 1}`, `Set ${done.length + 1} saved`)
    act('gym', text, (st) => ({ logs: { ...st.logs, [today]: [...(st.logs[today] ?? []), made] } }))
    setRir(null)
    if (kind === 'warm') return
    if (kind === 'set') {
      const after = guideAt(done.length + 1)
      if (after && done.length + 1 < item.sets) { setW(after.w); setR(after.r) }
      // In a superset the first exercise goes straight to the second. The rest comes after both.
      if (partner?.first) return partner.go()
    }
    setKind('set')
    startRest(item.rest)
    if (partner && !partner.first && !beat) partner.go()
  }
  const remove = (id: string) => act('gym', L('انحذفت المجموعة', 'Set deleted'), (st) => ({ logs: { ...st.logs, [today]: st.logs[today].filter((l) => l.id !== id) } }))
  const by = item.step ?? 2.5
  const barbell = /^(barbell|ez-bar|smith|trap-bar|seated-barbell)/.test(item.ex ?? '')
  const step = (n: number | null, by: number) => Math.max(0, Math.round(((n ?? 0) + by) * 100) / 100)

  const card = (
        <Card>
          <VStack gap={4}>
            <HStack justify="between" align="center">
              <Heading level={3}>{L('المجموعة', 'Set')} <span className="num">{done.length + 1}</span></Heading>
              <Text color="secondary"><span className="num">{done.length} / {item.sets}</span></Text>
            </HStack>
            <Text type="supporting">
              {L('المطلوب', 'Plan')}: <span className="num">{item.sets} × {item.reps || '—'}{minutes ? L(' دقيقة', ' min') : ''}{item.rir != null ? ` · RIR ${item.rir}` : ''}</span>
              {item.targets?.[done.length] && <> · {L('هذه المجموعة', 'this set')} <span className="num" dir="ltr">{fmt(item.targets[done.length].w)}×{item.targets[done.length].r}{item.targets[done.length].rir != null ? ` RIR ${item.targets[done.length].rir}` : ''}</span></>}
              {last && <><br />{L('آخر مرة', 'Last time')} (<span className="num">{shortDate(last.date)}</span>): <span className="num" dir="ltr">{setsText(last.sets)}</span></>}
              {item.note && <><br />{item.note}</>}
            </Text>
            {won && <div className="record" role="status"><Icon icon={Trophy} color="inherit" /><div>{L('رقم قياسي جديد!', 'New record!')}<span>{won}</span></div></div>}
            {advice && done.length < item.sets && <div className="advice"><b>{L('اقتراح اليوم', 'Today’s target')}: <span className="num">{fmt((advice.sets[done.length] ?? advice.sets.at(-1)!).w)}×{(advice.sets[done.length] ?? advice.sets.at(-1)!).r}</span></b><br />{why(advice, item.assist)}</div>}
            {partner && <Text type="supporting">{L('سوبرسِت مع', 'Superset with')} {partner.name}</Text>}
            {!minutes && <SegmentedControl layout="fill" label={L('نوع المجموعة', 'Kind of set')} value={kind} onChange={(v) => setKind(v as typeof kind)}><SegmentedControlItem value="set" label={L('عادية', 'Working')} /><SegmentedControlItem value="warm" label={L('إحماء', 'Warm-up')} /><SegmentedControlItem value="drop" label={L('دروب سِت', 'Drop set')} /></SegmentedControl>}
            <div className="two">
              {!minutes && <VStack gap={2}>
                <Num label={item.assist ? L('المساعدة (كجم)', 'Help (kg)') : L('الوزن (كجم)', 'Weight (kg)')} value={w} onChange={setW} placeholder="0" />
                <HStack gap={2}><Button width="100%" label={`−${by}`} onClick={() => setW(step(w, -by))} /><Button width="100%" label={`+${by}`} onClick={() => setW(step(w, by))} /></HStack>
              </VStack>}
              <VStack gap={2}>
                <Num label={minutes ? L('الدقائق', 'Minutes') : L('التكرارات', 'Reps')} value={r} onChange={setR} status={error ? L('اكتب عدد التكرارات', 'Enter the reps') : undefined} />
                <HStack gap={2}><Button width="100%" label="−1" onClick={() => setR(step(r, -1))} /><Button width="100%" label="+1" onClick={() => setR(step(r, 1))} /></HStack>
              </VStack>
            </div>
            {!minutes && (item.ex || barbell) && <HStack gap={2}>{barbell && <Button width="100%" label={L('الأقراص', 'Plates')} onClick={() => setSheet('plates')} />}{item.ex && !minutes && <Button width="100%" label={L('بدّل التمرين', 'Swap')} onClick={() => setSheet('swap')} />}</HStack>}
            {!minutes && kind === 'set' && <VStack gap={2}><Text type="label">{L('RIR: كم تكرار باقي عندك؟ (اختياري)', 'RIR: reps left in you (optional)')}</Text><SegmentedControl layout="fill" label="RIR" value={rir == null ? '' : String(rir)} onChange={(v) => setRir(v === String(rir) ? null : +v)}>{[0, 1, 2, 3, 4].map((n) => <SegmentedControlItem key={n} value={String(n)} label={String(n)} />)}</SegmentedControl></VStack>}
            <Button variant="primary" size="lg" width="100%" label={L('سجّل المجموعة', 'Save set')} onClick={add} />
            {left > 0 && <HStack justify="between" align="center"><Text weight="semibold">{L('الراحة', 'Rest')} <span className="num">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span></Text><Button size="sm" variant="ghost" label={L('تخطَّ', 'Skip')} onClick={stopRest} /></HStack>}
            {all.length > 0 && <div className="rows">
              {all.map((l) => (
                <HStack key={l.id} justify="between" align="center" paddingBlock={1}>
                  <Text>{l.k === 'warm' ? L('إحماء', 'Warm-up') : l.k === 'drop' ? L('دروب', 'Drop') : <span className="num">{done.indexOf(l) + 1}.</span>} <span className="num">{minutes ? l.r : `${fmt(l.w)}×${l.r}`}</span> {minutes ? L('دقيقة', 'min') : L('كجم', 'kg')}{l.rir != null && <> · <span className="num">RIR {l.rir}</span></>}</Text>
                  <IconButton variant="ghost" label={L('احذف المجموعة', 'Delete set')} icon={<Icon icon={Trash2} />} onClick={() => remove(l.id)} />
                </HStack>
              ))}
            </div>}
            {canUndo('gym') && <Button variant="ghost" icon={<Icon icon={Undo2} />} label={L('تراجع عن آخر تغيير', 'Undo last change')} onClick={() => undo('gym')} />}
          </VStack>
        </Card>
  )

  return (
    <Dialog isOpen onOpenChange={(o) => { if (!o) close() }} variant="fullscreen" padding={0}>
      <VStack gap={4} padding={4} style={{ maxWidth: 640, width: '100%', boxSizing: 'border-box', overflowX: 'clip', marginInline: 'auto', paddingTop: 'calc(env(safe-area-inset-top) + var(--spacing-4))', paddingBottom: 'calc(env(safe-area-inset-bottom) + 6rem)' }}>
        <DialogHeader title={swap ? L(`${exName(item)} (بديل اليوم)`, `${exName(item)} (today)`) : exName(item)} subtitle={x ? (item.name ? L(x.ar, x.en) : L(x.en, x.ar)) : undefined} onOpenChange={close} />
        {x ? <Stage x={x}>{card}</Stage> : <><Text type="supporting">{L('هذا التمرين أضفته بالاسم، وما له حركة ثلاثية الأبعاد.', 'You added this by name, so it has no 3D movement.')}</Text>{card}</>}
        {next && <Button size="lg" width="100%" label={L('التمرين التالي', 'Next exercise')} onClick={next} />}
      </VStack>
      {sheet === 'plates' && <PlateSheet weight={w ?? 0} close={() => setSheet(null)} />}
      {sheet === 'swap' && <SwapSheet item={planned} now={swap} close={() => setSheet(null)} />}
      <Snack />
    </Dialog>
  )
}
