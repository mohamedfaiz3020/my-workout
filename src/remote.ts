/** The optional free server (worker/worker.js): notifications and WHOOP. */
import { get, set, type WhoopData } from './store'

const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
function key() {
  const old = get().whoop.key
  if (old) return old
  const made = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('')
  set({ whoop: { ...get().whoop, key: made } })
  return made
}
async function call<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(get().whoop.url.replace(/\/+$/, '') + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { authorization: `Bearer ${key()}`, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!response.ok) throw new Error(String(response.status))
  return response.json() as Promise<T>
}

export const pushPossible = () => !__PREVIEW__ && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
export async function syncPush() {
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('denied')
  const { key: server } = await call<{ key: string }>('/vapid')
  const worker = await navigator.serviceWorker.ready
  const sub = (await worker.pushManager.getSubscription()) ?? (await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(server) }))
  const reminders = get().reminders.filter((r) => r.on).map((r) => ({ days: r.days, times: r.times, text: r.text }))
  await call('/push', { sub: sub.toJSON(), zone: Intl.DateTimeFormat().resolvedOptions().timeZone, reminders, title: get().lang === 'ar' ? 'تمريني' : 'Tamreeni' })
}
export const testPush = () => call('/push/test', {})
export async function linkWhoop() {
  const { url } = await call<{ url: string }>('/whoop/start', { back: location.href })
  location.href = url
}
export async function loadWhoop() {
  const data = await call<WhoopData & { linked: boolean }>('/whoop/today')
  set({ whoop: { ...get().whoop, linked: data.linked, data: data.linked ? data : undefined, at: Date.now() } })
  return data.linked
}
