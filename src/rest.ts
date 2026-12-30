/** The rest timer goes on when you move to another exercise or close the screen. */
import { useEffect, useState, useSyncExternalStore } from 'react'
let until = 0
let sound: AudioContext | null = null
let timer: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
function ring() {
  until = 0
  emit()
  navigator.vibrate?.([200, 100, 200])
  if (sound) for (const at of [0, 0.25]) {
    const [o, g] = [sound.createOscillator(), sound.createGain()]
    o.frequency.value = 880; g.gain.value = 0.15
    o.connect(g).connect(sound.destination); o.start(sound.currentTime + at); o.stop(sound.currentTime + at + 0.15)
  }
}
export function startRest(seconds: number) {
  // Sound is only allowed after a touch, so it is made ready here.
  try { sound ??= new AudioContext(); void sound.resume() } catch { /* no sound */ }
  clearTimeout(timer)
  until = seconds > 0 ? Date.now() + seconds * 1000 : 0
  if (until) timer = setTimeout(ring, seconds * 1000)
  emit()
}
export const stopRest = () => startRest(0)
export function useRest() {
  const end = useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), () => until)
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!end) return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [end])
  return end ? Math.max(0, Math.ceil((end - now) / 1000)) : 0
}
