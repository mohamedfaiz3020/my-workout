import { useMemo, useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Selector } from '@astryxdesign/core/Selector'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Token } from '@astryxdesign/core/Token'
import { VStack } from '@astryxdesign/core/VStack'
import { Check, ChevronDown, ChevronUp, Pencil, Plus, Undo2 } from 'lucide-react'
import { byId, catalog, muscles } from './catalog'
import { matches, uid, type PlanItem } from './logic'
import { act, canUndo, fresh, ownPlan, undo, useStore } from './store'
import templates from './data/templates.json'
import { dayName, exName, fmt, L, Num, Sheet } from './ui'
import { Stage } from './Stage'
import { Week } from './Today'

type Ready = { id: string; ar: string; en: string; sa: string; se: string; plan: Record<string, { name: string; items: PlanItem[] }> }
/** The ready plans. Nobody has to use one. */
export function Templates({ done }: { done?: () => void }) {
  const s = useStore()
  const [open, setOpen] = useState<string | null>(null)
  const use = (t: Ready) => {
    if (__PREVIEW__ && t.id === 'ppl6') void ownPlan()
    else act('gym', L('صار جدولك', 'Now your plan'), () => ({ plan: { ...fresh().plan, ...Object.fromEntries(Object.entries(t.plan).map(([d, v]) => [d, { name: v.name, items: v.items.map((i) => ({ ...i, uid: uid() })) }])) } }))
    done?.()
  }
  return <div className="rows">{(templates as unknown as Ready[]).map((t) => (
    <VStack key={t.id} gap={2} paddingBlock={3}>
      <HStack justify="between" align="center" gap={3}>
        <VStack gap={0}><Text weight="semibold">{L(t.ar, t.en)}</Text><Text type="supporting">{L(t.sa, t.se)}</Text></VStack>
        <Button size="sm" variant="ghost" label={open === t.id ? L('إخفاء', 'Hide') : L('شوفه', 'Look')} onClick={() => setOpen(open === t.id ? null : t.id)} />
      </HStack>
      {open === t.id && <>{Object.entries(t.plan).map(([d, v]) => <Text key={d} type="supporting"><b>{dayName(+d)}: {v.name.split(' · ')[s.lang === 'ar' ? 0 : v.name.split(' · ').length - 1]}</b><br />{v.items.map((i) => exName(i)).join('، ')}</Text>)}
        <Button variant="primary" width="100%" label={L('خلّه جدولي', 'Make it my plan')} onClick={() => use(t)} /></>}
    </VStack>))}</div>
}

function Picker({ close, pick }: { close: () => void; pick: (list: Pick<PlanItem, 'ex' | 'name'>[]) => void }) {
  const [chosen, setChosen] = useState<string[]>([])
  const [q, setQ] = useState('')
  const [muscle, setMuscle] = useState<string | null>(null)
  const [more, setMore] = useState(40)
  const found = useMemo(() => catalog.filter((x) => (!muscle || x.m[0]?.[1] === muscle) && (!q.trim() || matches(`${x.ar} ${x.en} ${x.m.map((m) => m[0] + ' ' + m[1]).join(' ')}`, q))), [q, muscle])
  return (
    <Sheet open close={close} title={L('اختر التمرين', 'Choose an exercise')}>
      <TextInput label={L('بحث بالعربي أو الإنجليزي', 'Search in Arabic or English')} startIcon="search" size="lg" hasClear value={q} onChange={(v) => { setQ(v); setMore(40) }} placeholder={L('مثال: بنش مائل دمبل', 'e.g. incline dumbbell')} />
      <div className="chips">{muscles.map(([en, ar]) => <Token key={en} size="lg" color={muscle === en ? 'red' : 'default'} label={L(ar, en)} onClick={() => { setMuscle(muscle === en ? null : en); setMore(40) }} />)}</div>
      {q.trim() && <Button icon={<Icon icon={Plus} />} label={L(`أضف «${q.trim()}» بالاسم (بدون حركة)`, `Add “${q.trim()}” by name (no 3D)`)} onClick={() => pick([{ name: q.trim() }])} />}
      <Text type="supporting"><span className="num">{found.length}</span> {L('تمرين بحركة ثلاثية الأبعاد', 'exercises in 3D')}</Text>
      <div className="rows">
        {found.slice(0, more).map((x) => <button key={x.id} className="row" aria-pressed={chosen.includes(x.id)} onClick={() => setChosen(chosen.includes(x.id) ? chosen.filter((o) => o !== x.id) : [...chosen, x.id])}>
          <span className={`badge ${chosen.includes(x.id) ? 'ok' : ''}`}>{chosen.includes(x.id) ? chosen.indexOf(x.id) + 1 : '3D'}</span><span><Text weight="semibold">{L(x.ar, x.en)}</Text><Text type="supporting">{L(x.en, x.ar)} · {x.m[0] ? L(x.m[0][0], x.m[0][1]) : ''}</Text></span><Icon icon={chosen.includes(x.id) ? Check : Plus} color="secondary" />
        </button>)}
      </div>
      {found.length > more && <Button label={L('عرض المزيد', 'Show more')} onClick={() => setMore(more + 60)} />}
      {chosen.length > 0 && <div className="stick"><Button variant="primary" size="lg" width="100%" label={L(`أضف ${chosen.length} للجدول`, `Add ${chosen.length} to the plan`)} onClick={() => pick(chosen.map((ex) => ({ ex })))} /></div>}
    </Sheet>
  )
}

function Editor({ item, isNew, save, remove, close }: { item: PlanItem; isNew: boolean; save: (i: PlanItem) => void; remove: () => void; close: () => void }) {
  const [i, setI] = useState(item)
  const [bad, setBad] = useState(false)
  const x = i.ex ? byId.get(i.ex) : undefined
  return (
    <Sheet open close={close} title={exName(i)}>
      {x && <Stage x={x} />}
      <div className="two">
        <Num label={L('المجموعات', 'Sets')} value={i.sets || null} onChange={(n) => setI({ ...i, sets: n ? Math.round(n) : 0 })} status={bad && !(i.sets >= 1 && i.sets <= 30) ? L('من 1 إلى 30', '1 to 30') : undefined} />
        <TextInput size="lg" label={i.unit ? L('الدقائق', 'Minutes') : L('التكرارات', 'Reps')} value={i.reps} onChange={(reps) => setI({ ...i, reps })} placeholder="8-12" />
        <Num label={L('الوزن (كجم)', 'Weight (kg)')} value={i.weight} onChange={(weight) => setI({ ...i, weight })} />
        <Num label={L('الراحة (ثانية)', 'Rest (seconds)')} value={i.rest} onChange={(n) => setI({ ...i, rest: n ?? 0 })} />
        <Num label="RIR" value={i.rir ?? null} onChange={(rir) => setI({ ...i, rir })} />
        <Selector size="lg" label={L('النوع', 'Counted in')} value={i.unit ?? 'reps'} options={[{ value: 'reps', label: L('تكرارات', 'Reps') }, { value: 'min', label: L('دقائق', 'Minutes') }]} onChange={(v) => setI({ ...i, unit: v === 'min' ? 'min' : undefined })} />
        <Num label={L('مقدار الزيادة (كجم)', 'Weight step (kg)')} value={i.step ?? null} placeholder={L('تلقائي', 'Automatic')} onChange={(n) => setI({ ...i, step: n && n <= 50 ? n : undefined })} />
        <Selector size="lg" label={L('معنى الوزن', 'The weight is')} value={i.assist ? 'help' : 'load'} options={[{ value: 'load', label: L('وزن أرفعه', 'What I lift') }, { value: 'help', label: L('مساعدة من الجهاز', 'Help from a machine') }]} onChange={(v) => setI({ ...i, assist: v === 'help' || undefined })} />
      </div>
      {!isNew && <Switch label={L('سوبرسِت مع التمرين اللي بعده', 'Superset with the next exercise')} value={!!i.link} onChange={(link) => setI({ ...i, link: link || undefined })} />}
      <TextInput size="lg" label={L('ملاحظة', 'Note')} value={i.note ?? ''} onChange={(note) => setI({ ...i, note })} />
      <Button variant="primary" size="lg" width="100%" label={isNew ? L('أضف للجدول', 'Add to plan') : L('احفظ', 'Save')} onClick={() => (i.sets >= 1 && i.sets <= 30 ? save(i.sets !== item.sets || i.weight !== item.weight || i.reps !== item.reps ? { ...i, targets: undefined } : i) : setBad(true))} />
      {!isNew && <Button variant="destructive" size="lg" width="100%" label={L('احذف من الجدول', 'Remove from plan')} onClick={remove} />}
    </Sheet>
  )
}

export function Plan() {
  const s = useStore()
  const [day, setDay] = useState(new Date().getDay())
  const [picking, setPicking] = useState(false)
  const [ready, setReady] = useState(false)
  const [edit, setEdit] = useState<{ item: PlanItem; isNew: boolean } | null>(null)
  const plan = s.plan[day]
  const change = (text: string, items: PlanItem[]) => act('gym', text, (st) => ({ plan: { ...st.plan, [day]: { ...st.plan[day], items } } }))
  const move = (n: number, by: number) => {
    const items = [...plan.items]
    ;[items[n], items[n + by]] = [items[n + by], items[n]]
    change(L('تغيّر الترتيب', 'Order changed'), items)
  }
  return (
    <VStack gap={5}>
      <HStack justify="between" align="center">
        <Heading level={1}>{L('جدولي', 'My plan')}</Heading>
        <IconButton variant="ghost" label={L('تراجع', 'Undo')} isDisabled={!canUndo('gym')} icon={<Icon icon={Undo2} />} onClick={() => undo('gym')} />
      </HStack>
      <Week value={day} onChange={setDay} />
      <TextInput size="lg" label={L(`اسم يوم ${dayName(day)}`, `Name for ${dayName(day)}`)} value={plan.name} placeholder={L('مثال: دفع (Push)', 'e.g. Push')}
        onChange={(name) => act('gym', L('تغيّر الاسم', 'Name changed'), (st) => ({ plan: { ...st.plan, [day]: { ...st.plan[day], name } } }))} />
      <Card>
        {plan.items.length ? <div className="rows">{plan.items.map((i, n) => (
          <VStack key={i.uid} gap={1} paddingBlock={3}>
            <VStack gap={0.5}><Text weight="semibold">{exName(i)}{i.star ? ' ⭐' : ''}</Text><Text type="supporting"><span className="num">{i.unit ? `${i.reps} ${L('دقيقة', 'min')}` : `${i.sets} × ${i.reps || '—'}`}{i.weight ? ` · ${fmt(i.weight)} kg` : ''} · {i.rest}s</span>{i.ex ? ' · 3D' : ''}</Text></VStack>
            <HStack gap={1}>
              <Button size="sm" icon={<Icon icon={Pencil} />} label={L('تعديل', 'Edit')} onClick={() => setEdit({ item: i, isNew: false })} />
              <IconButton size="sm" variant="ghost" label={L('للأعلى', 'Move up')} isDisabled={n === 0} icon={<Icon icon={ChevronUp} />} onClick={() => move(n, -1)} />
              <IconButton size="sm" variant="ghost" label={L('للأسفل', 'Move down')} isDisabled={n === plan.items.length - 1} icon={<Icon icon={ChevronDown} />} onClick={() => move(n, 1)} />
            </HStack>
          </VStack>))}</div>
          : <EmptyState title={L('يوم راحة', 'Rest day')} description={L('أضف تمرين إذا كان عندك تدريب في هذا اليوم.', 'Add an exercise if you train on this day.')} />}
      </Card>
      <Button variant="primary" size="lg" width="100%" icon={<Icon icon={Plus} />} label={L('أضف تمرين', 'Add exercise')} onClick={() => setPicking(true)} />
      {!plan.items.length && Object.values(s.plan).some((d) => d.items.length) && (
        <Selector label={L('أو انسخ يوم كامل', 'Or copy a whole day')} placeholder={L('اختر اليوم', 'Choose a day')} value={undefined}
          options={[0, 1, 2, 3, 4, 5, 6].filter((d) => s.plan[d].items.length).map((d) => ({ value: String(d), label: `${dayName(d)}${s.plan[d].name ? ' · ' + s.plan[d].name : ''}` }))}
          onChange={(v) => v && act('gym', L('انتسخ اليوم', 'Day copied'), (st) => ({ plan: { ...st.plan, [day]: { name: st.plan[+v].name, items: st.plan[+v].items.map((i) => ({ ...i, uid: uid() })) } } }))} />
      )}
      <Button size="lg" width="100%" label={L('اختر جدول جاهز', 'Choose a ready plan')} onClick={() => setReady(true)} />
      {ready && <Sheet open close={() => setReady(false)} title={L('جداول جاهزة', 'Ready plans')}><Text type="supporting">{L('الجدول الجديد يستبدل الحالي، وسجل أوزانك يبقى. وتقدر تتراجع.', 'A new plan replaces this one. Your history stays, and you can undo.')}</Text><Templates done={() => setReady(false)} /></Sheet>}
      {picking && <Picker close={() => setPicking(false)} pick={(list) => {
        setPicking(false)
        const made = list.map((p) => ({ uid: uid(), ...p, sets: 3, reps: '10', weight: null, rest: 90 }))
        if (made.length === 1) setEdit({ isNew: true, item: made[0] })
        else change(L(`انضافت ${made.length} تمارين`, `${made.length} exercises added`), [...plan.items, ...made])
      }} />}
      {edit && <Editor key={edit.item.uid} {...edit} close={() => setEdit(null)}
        save={(i) => { change(edit.isNew ? L('انضاف التمرين', 'Exercise added') : L('انحفظ التعديل', 'Saved'), edit.isNew ? [...plan.items, i] : plan.items.map((o) => (o.uid === i.uid ? i : o))); setEdit(null) }}
        remove={() => { change(L('انحذف التمرين', 'Exercise removed'), plan.items.filter((o) => o.uid !== edit.item.uid)); setEdit(null) }} />}
    </VStack>
  )
}
