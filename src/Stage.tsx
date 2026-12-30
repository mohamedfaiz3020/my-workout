import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Spinner } from '@astryxdesign/core/Spinner'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { VStack } from '@astryxdesign/core/VStack'
import type { ExercisePlayer } from './player'
import type { Exercise } from './catalog'
import { L } from './ui'
import { get, set, useStore } from './store'

/** Only the moving figure, for the picture at the top of the day. It stops when nobody can see it. */
export function Figure({ x, paused }: { x: Exercise; paused: boolean }) {
  const { sex } = useStore()
  const canvas = useRef<HTMLCanvasElement>(null)
  const player = useRef<ExercisePlayer | null>(null)
  const [seen, setSeen] = useState(true)
  const run = seen && !paused
  useEffect(() => {
    let gone = false
    void import('./player').then(async ({ ExercisePlayer }) => {
      if (gone || !canvas.current) return
      player.current ??= new ExercisePlayer(canvas.current, { data: './data', accent: 0x7fe0ee })
      player.current.speed = 0.7
      await player.current.load(x.id, __PREVIEW__ ? 'male' : sex, x.m.map((m) => m[2]))
    }).catch(() => {})
    return () => { gone = true }
  }, [x, sex])
  useEffect(() => { if (run) player.current?.play(); else player.current?.pause() }, [run])
  useEffect(() => {
    const look = new IntersectionObserver(([e]) => setSeen(e.isIntersecting))
    look.observe(canvas.current!)
    return () => { look.disconnect(); player.current?.dispose(); player.current = null }
  }, [])
  return <canvas ref={canvas} aria-hidden="true" />
}

/** The moving figure, with its muscles, the common mistakes and the speed. */
export function Stage({ x, children }: { x: Exercise; children?: ReactNode }) {
  const { sex } = useStore()
  const canvas = useRef<HTMLCanvasElement>(null)
  const player = useRef<ExercisePlayer | null>(null)
  const [ready, setReady] = useState<'loading' | 'ok' | 'failed'>('loading')
  const [playing, setPlaying] = useState(true)
  const [slow, setSlow] = useState(false)
  const [muscle, setMuscle] = useState(0)
  const [mistake, setMistake] = useState<string | null>(null)
  const [tries, setTries] = useState(0)

  useEffect(() => {
    let gone = false
    setReady('loading'); setMuscle(0); setMistake(null)
    void (async () => {
      try {
        const { ExercisePlayer } = await import('./player')
        if (gone || !canvas.current) return
        player.current ??= new ExercisePlayer(canvas.current, { data: './data', accent: 0xff4b3e, onMuscle: (m) => { setMuscle(m); player.current?.select(m) } })
        const done = await player.current.load(x.id, __PREVIEW__ ? 'male' : sex, x.m.map((m) => m[2]))
        if (done && !gone) setReady('ok')
      } catch (error) {
        if (!gone && (error as Error).name !== 'AbortError') setReady('failed')
      }
    })()
    return () => { gone = true }
  }, [x, sex, tries])
  useEffect(() => () => { player.current?.dispose(); player.current = null }, [])

  const pick = (id: string | null) => {
    setMistake(id); setMuscle(0)
    const m = x.e.find((e) => e[0] === id)
    player.current?.compare(m ? { id: m[0], region: m[1] } : null)
  }
  return (
    <VStack gap={3}>
      <div className="stage">
        <canvas ref={canvas} role="img" aria-label={L(`حركة ${x.ar} ثلاثية الأبعاد`, `${x.en} in 3D`)} />
        {ready === 'loading' && <div className="msg"><Spinner label={L('تحميل الحركة…', 'Loading…')} /></div>}
        {ready === 'failed' && <div className="msg"><VStack gap={2} align="center"><Text>{L('ما قدرت أحمّل الحركة', 'The movement did not load')}</Text><Button label={L('حاول مرة ثانية', 'Try again')} onClick={() => setTries(tries + 1)} /></VStack></div>}
        {ready === 'ok' && (
          <div className="over">
            <Button size="sm" label={playing ? L('إيقاف', 'Pause') : L('تشغيل', 'Play')} onClick={() => { if (playing) player.current?.pause(); else player.current?.play(); setPlaying(!playing) }} />
            {!__PREVIEW__ && <Button size="sm" label={get().sex === 'male' ? L('مجسم رجل', 'Male') : L('مجسم امرأة', 'Female')} onClick={() => set({ sex: get().sex === 'male' ? 'female' : 'male' })} />}
            <Button size="sm" label={slow ? L('سرعة عادية', 'Normal speed') : L('بطيء', 'Slow')} onClick={() => { if (player.current) player.current.speed = slow ? 1 : 0.4; setSlow(!slow) }} />
          </div>
        )}
      </div>
      {children}
      <Text type="supporting">{L('العضلات: اضغط عضلة لتشوفها وحدها', 'Muscles: tap one to see it alone')}</Text>
      <div className="chips">
        {x.m.map((m, i) => <Token key={m[1]} size="lg" color={muscle === i + 1 ? 'red' : 'default'} label={L(m[0], m[1])} onClick={() => { const n = muscle === i + 1 ? 0 : i + 1; if (mistake) pick(null); setMuscle(n); player.current?.select(n) }} />)}
      </div>
      {x.e.length > 0 && <>
        <Text type="supporting">{L('أخطاء شائعة: اضغط الخطأ لتشوفه', 'Common mistakes: tap one to see it')}</Text>
        <div className="chips">
          {x.e.map((m) => <Token key={m[0]} size="lg" color={mistake === m[0] ? 'orange' : 'default'} label={L(m[2], m[3])} onClick={() => pick(mistake === m[0] ? null : m[0])} />)}
        </div>
      </>}
    </VStack>
  )
}
