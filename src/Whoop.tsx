import { useEffect, useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { loadWhoop } from './remote'
import { get, useStore } from './store'
import { fmt, L } from './ui'

export function WhoopCard() {
  const { whoop } = useStore()
  const [failed, setFailed] = useState(false)
  const load = () => loadWhoop().then(() => setFailed(false), () => setFailed(true))
  useEffect(() => {
    const fresh = () => { const w = get().whoop; if (w.url && document.visibilityState === 'visible' && Date.now() - (w.at ?? 0) > 900_000) void load() }
    fresh()
    document.addEventListener('visibilitychange', fresh)
    return () => document.removeEventListener('visibilitychange', fresh)
  }, [whoop.url])
  if (!whoop.linked || !whoop.data) return null
  const d = whoop.data
  const rows: [string, number | null | undefined, string][] = [
    [L('التعافي', 'Recovery'), d.recovery, '%'], [L('النوم', 'Sleep'), d.sleep, '%'], ['Strain', d.strain, ''],
    ['HRV', d.hrv, L(' م.ث', ' ms')], [L('نبض الراحة', 'Resting HR'), d.rhr, ''], [L('سعرات محروقة', 'kcal burned'), d.kcal, ''],
  ]
  return (
    <Card><VStack gap={3}>
      <HStack justify="between" align="center"><Heading level={3}>WHOOP</Heading><Button size="sm" variant="ghost" label={L('تحديث', 'Refresh')} onClick={() => void load()} /></HStack>
      <div className="three">{rows.map(([t, n, u]) => <VStack key={t} gap={0}><span className="figure"><b className="dot">{n == null ? '—' : fmt(Math.round(n * 10) / 10) + u}</b></span><Text type="supporting">{t}</Text></VStack>)}</div>
      {failed && <Text type="supporting">{L('ما قدرت أحدّث البيانات. هذه آخر قراءة محفوظة.', 'Could not refresh. This is the last saved reading.')}</Text>}
      {d.workouts?.map((w) => <Text key={w.start} type="supporting">{w.sport} · Strain <span className="num">{w.strain ?? '—'}</span> · <span className="num">{w.kcal ?? '—'}</span> {L('سعرة', 'kcal')} · <span className="num">{w.avg ?? '—'}</span> bpm</Text>)}
    </VStack></Card>
  )
}
