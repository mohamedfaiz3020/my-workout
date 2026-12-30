import { useState } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { Selector } from '@astryxdesign/core/Selector'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Token } from '@astryxdesign/core/Token'
import { VStack } from '@astryxdesign/core/VStack'
import { calendar, dayKey, spread, uid, type Reminder } from './logic'
import { linkWhoop, loadWhoop, pushPossible, syncPush, testPush } from './remote'
import { fresh, get, replaceAll, revive, set, useStore, type State } from './store'
import { dayName, L, Num } from './ui'

const time = (label: string, value: string, onChange: (v: string) => void) => (
  <label style={{ display: 'grid', gap: 4 }}><Text type="label">{label}</Text>
    <input type="time" value={value} onChange={(e) => e.target.value && onChange(e.target.value)} style={{ font: 'inherit', fontSize: 16, minHeight: 44, width: '100%', boxSizing: 'border-box', paddingInline: 'var(--spacing-3)', color: 'var(--color-text-primary)', background: 'var(--color-background-surface)', border: '1px solid var(--color-border-control)', borderRadius: 'var(--radius-element)' }} /></label>
)

function ReminderRow({ r }: { r: Reminder }) {
  const put = (p: Partial<Reminder>) => set({ reminders: get().reminders.map((o) => (o.id === r.id ? { ...o, ...p } : o)) })
  const gap = r.times.length > 1 ? (Number(r.times[1].slice(0, 2)) * 60 + Number(r.times[1].slice(3)) - Number(r.times[0].slice(0, 2)) * 60 - Number(r.times[0].slice(3))) / 60 : 2
  const [until, setUntil] = useState(r.times.at(-1) ?? '21:00')
  return (
    <VStack gap={3} paddingBlock={3}>
      <Switch labelPosition="start" labelSpacing="spread" width="100%" label={{ workout: L('التمرين', 'Workout'), water: L('الماء', 'Water'), meal: L('الوجبات', 'Meals'), custom: r.text || L('تذكير', 'Reminder') }[r.kind]} value={r.on}
        onChange={(on) => put({ on, ...(on && r.kind === 'workout' ? { days: [0, 1, 2, 3, 4, 5, 6].filter((d) => get().plan[d].items.length) } : {}) })} />
      {r.on && <>
        {r.kind === 'water' ? <>
          <div className="two">{time(L('من', 'From'), r.times[0], (v) => put({ times: spread(v, until, gap) }))}{time(L('إلى', 'To'), until, (v) => { setUntil(v); if (v > r.times[0]) put({ times: spread(r.times[0], v, gap) }) })}</div>
          <Selector label={L('كل', 'Every')} value={String(gap)} options={['1', '1.5', '2', '3', '4'].map((v) => ({ value: v, label: `${v} ${L('ساعة', 'h')}` }))} onChange={(v) => v && put({ times: spread(r.times[0], until, +v) })} />
        </> : <div className="two">{r.times.map((t, i) => <div key={i}>{time(r.times.length > 1 ? `${L('الوقت', 'Time')} ${i + 1}` : L('الوقت', 'Time'), t, (v) => put({ times: r.times.map((o, k) => (k === i ? v : o)) }))}</div>)}</div>}
        {r.kind === 'custom' && <TextInput label={L('نص التذكير', 'Text')} value={r.text} onChange={(text) => put({ text })} />}
        <HStack gap={1} wrap="wrap">{[0, 1, 2, 3, 4, 5, 6].map((d) => <Token key={d} size="lg" color={r.days.includes(d) ? 'green' : 'default'} label={dayName(d, true)} onClick={() => put({ days: r.days.includes(d) ? r.days.filter((o) => o !== d) : [...r.days, d].sort() })} />)}</HStack>
        {r.kind === 'custom' && <Button size="sm" variant="ghost" label={L('احذف التذكير', 'Delete')} onClick={() => set({ reminders: get().reminders.filter((o) => o.id !== r.id) })} />}
      </>}
    </VStack>
  )
}

export function Settings() {
  const s = useStore()
  const [say, setSay] = useState<{ ok: boolean; text: string } | null>(null)
  const [code, setCode] = useState('')
  const [url, setUrl] = useState(s.whoop.url)
  const [sure, setSure] = useState(false)
  const on = s.reminders.some((r) => r.on)
  const run = async (work: () => Promise<unknown>, good: string, bad: string) => {
    try { await work(); setSay({ ok: true, text: good }) } catch (e) { setSay({ ok: false, text: (e as Error).message === 'denied' ? L('الإشعارات مرفوضة من إعدادات الجوال', 'Notifications are blocked in the phone settings') : bad }) }
  }
  const download = (name: string, type: string, text: string) => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type }))
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
  }
  const backup = () => { const { whoop, ...rest } = s; return JSON.stringify({ ...rest, whoop: { ...whoop, key: '', linked: false, data: undefined } } satisfies State) }
  const bring = () => {
    let next: State | null = null
    try { next = revive(JSON.parse(code)) } catch { /* not a backup */ }
    if (!next) return setSay({ ok: false, text: L('النص ليس نسخة احتياطية صحيحة', 'This is not a valid backup') })
    replaceAll({ ...next, whoop: s.whoop })
    setCode(''); setSay({ ok: true, text: L('رجعت بياناتك', 'Your data is back') })
  }
  return (
    <VStack gap={5}>
      <Heading level={1}>{L('الإعدادات', 'Settings')}</Heading>
      {say && <Banner key={say.text} status={say.ok ? 'success' : 'error'} title={say.text} isDismissable onDismiss={() => setSay(null)} />}
      <Card><VStack gap={4}>
        <SegmentedControl layout="fill" size="lg" label="اللغة / Language" value={s.lang} onChange={(v) => set({ lang: v as State['lang'] })}><SegmentedControlItem value="ar" label="العربية" /><SegmentedControlItem value="en" label="English" /></SegmentedControl>
        <SegmentedControl layout="fill" size="lg" label={L('المظهر', 'Appearance')} value={s.mode} onChange={(v) => set({ mode: v as State['mode'] })}><SegmentedControlItem value="system" label={L('تلقائي', 'Auto')} /><SegmentedControlItem value="light" label={L('فاتح', 'Light')} /><SegmentedControlItem value="dark" label={L('داكن', 'Dark')} /></SegmentedControl>
        <div className="two">
          <Num label={L('هدف الماء (مل)', 'Water goal (ml)')} value={s.waterGoal} onChange={(v) => v && v >= 250 && v <= 10000 && set({ waterGoal: v })} />
          <Num label={L('حجم العلبة (مل)', 'Bottle size (ml)')} value={s.cup} onChange={(v) => v && v >= 50 && v <= 3000 && set({ cup: v })} />
        </div>
        <Switch labelPosition="start" labelSpacing="spread" width="100%" label={L('اقترح لي وزن كل تمرين', 'Suggest the weight for each exercise')} value={s.auto} onChange={(auto) => set({ auto })} />
      </VStack></Card>
      <Card><VStack gap={2}>
        <Heading level={3}>{L('التذكيرات', 'Reminders')}</Heading>
        <div className="rows">{s.reminders.map((r) => <ReminderRow key={r.id} r={r} />)}</div>
        <Button size="sm" label={L('تذكير جديد', 'New reminder')} onClick={() => set({ reminders: [...s.reminders, { id: uid(), kind: 'custom', on: true, days: [0, 1, 2, 3, 4, 5, 6], times: ['10:00'], text: L('تذكير', 'Reminder') }] })} />
        {__PREVIEW__ ? <Text type="supporting">{L('هذه نسخة تجربة. الإشعارات تشتغل بعد نشر التطبيق على رابطه.', 'This is a preview. Notifications work once the app is on its own link.')}</Text> : <>
          <Button variant="primary" size="lg" width="100%" isDisabled={!on} label={L('أضفها لتقويم الجوال', 'Add to the phone calendar')} onClick={() => download('tamreeni.ics', 'text/calendar;charset=utf-8', calendar(get().reminders))} />
          <Text type="supporting">{L('التقويم ينبهك بدون إنترنت وبدون سيرفر. إذا غيّرت المواعيد، احذف القديمة من التقويم وأضفها من جديد.', 'The calendar alerts you without a server. If you change the times, delete the old events and add them again.')}</Text>
          {s.whoop.url && pushPossible() && <HStack gap={2}><Button label={L('فعّل إشعارات التطبيق', 'Turn on app notifications')} onClick={() => void run(syncPush, L('تفعّلت الإشعارات', 'Notifications are on'), L('ما قدرت أفعّلها. تأكد من رابط السيرفر.', 'That did not work. Check the server address.'))} /><Button variant="ghost" label={L('جرّب', 'Test')} onClick={() => void run(testPush, L('انرسل إشعار تجربة', 'Test sent'), L('ما انرسل. فعّل الإشعارات أول.', 'Not sent. Turn notifications on first.'))} /></HStack>}
        </>}
      </VStack></Card>
      <Card><VStack gap={3}>
        <Heading level={3}>WHOOP</Heading>
        {__PREVIEW__ ? <Text type="supporting">{L('الربط يشتغل بعد نشر التطبيق. يجيب التعافي والنوم والـ Strain وسعرات التمرين. الأوزان والتكرارات تسجلها هنا لأن WHOOP ما يتيحها.', 'Linking works once the app is published. It brings recovery, sleep, strain and workout calories. Weights and reps are logged here, since WHOOP does not share them.')}</Text> : <>
          <TextInput type="url" label={L('رابط السيرفر المجاني', 'Address of the free server')} value={url} onChange={setUrl} placeholder="https://….workers.dev" />
          <HStack gap={2} wrap="wrap">
            <Button label={L('احفظ الرابط', 'Save')} onClick={() => { const v = url.trim(); if (v && !/^https:\/\/[^\s]+$/.test(v)) return setSay({ ok: false, text: L('الرابط لازم يبدأ بـ https', 'The address must start with https') }); set({ whoop: { ...s.whoop, url: v } }); setSay({ ok: true, text: L('انحفظ', 'Saved') }) }} />
            {s.whoop.url && <Button variant="primary" label={s.whoop.linked ? L('أعد الربط', 'Link again') : L('اربط WHOOP', 'Link WHOOP')} onClick={() => void run(linkWhoop, L('يفتح WHOOP…', 'Opening WHOOP…'), L('السيرفر ما رد', 'The server did not answer'))} />}
            {s.whoop.url && <Button variant="ghost" label={L('تأكد من الربط', 'Check link')} onClick={() => void run(async () => { if (!(await loadWhoop())) throw new Error() }, L('WHOOP مربوط', 'WHOOP is linked'), L('غير مربوط للحين', 'Not linked yet'))} />}
          </HStack></>}
      </VStack></Card>
      <Card><VStack gap={3}>
        <Heading level={3}>{L('نسخة احتياطية', 'Backup')}</Heading>
        <Text type="supporting">{L('بياناتك محفوظة في هذا الجوال فقط. انسخها إذا بتغيّر جوالك أو تنقلها للتطبيق بعد النشر.', 'Your data is only on this phone. Copy it before you change phones, or to move it to the published app.')}</Text>
        <HStack gap={2} wrap="wrap"><Button label={L('انسخ بياناتي', 'Copy my data')} onClick={() => void run(() => navigator.clipboard.writeText(backup()), L('انتسخت. الصقها في الملاحظات.', 'Copied. Paste it into your notes.'), L('ما انتسخت', 'Not copied'))} />
          {!__PREVIEW__ && <Button label={L('نزّل ملف', 'Download')} onClick={() => download(`tamreeni-${dayKey()}.json`, 'application/json', backup())} />}</HStack>
        <TextArea label={L('الصق نسخة لاسترجاعها', 'Paste a backup to restore')} rows={2} value={code} onChange={setCode} />
        <Button isDisabled={!code.trim()} label={L('استرجع (يستبدل الحالي)', 'Restore (replaces current)')} onClick={bring} />
      </VStack></Card>
      <Card><VStack gap={2}>{sure ? <><Text>{L('ينحذف جدولك وسجلك ووجباتك من هذا الجوال نهائياً.', 'Your plan, history and meals on this phone are deleted for good.')}</Text><HStack gap={2}><Button variant="destructive" label={L('نعم، امسح كل شيء', 'Yes, delete everything')} onClick={() => { replaceAll({ ...fresh(), lang: s.lang }); setSure(false) }} /><Button label={L('إلغاء', 'Cancel')} onClick={() => setSure(false)} /></HStack></> : <Button variant="ghost" label={L('امسح كل البيانات وابدأ فاضي', 'Delete everything and start empty')} onClick={() => setSure(true)} />}</VStack></Card>
      <details><summary>{L('المصادر والتراخيص', 'Sources and licenses')}</summary>
        <Text type="supporting">3D: TalktoFit 3D Exercises (MIT, © cihataykas). Machines: gym3d (MIT, © devteamdrew), <a href="./THIRD_PARTY.txt">license</a>. Design: Astryx (MIT, © Meta). Saudi dishes: Frontiers in Nutrition 2025, 10.3389/fnut.2025.1658078 (CC BY 4.0). Foods: USDA reference values. Barcodes: Open Food Facts (ODbL). Muscle map: body-highlighter (MIT, © GV79). Scanner: barcode-detector and zxing-wasm (MIT).</Text></details>
    </VStack>
  )
}
