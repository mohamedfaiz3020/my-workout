import { createDecipheriv, createECDH, hkdfSync } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
// @ts-expect-error plain JavaScript
import worker, { due, seal } from './worker.js'
const phone = createECDH('prime256v1'); phone.generateKeys()
const auth = Buffer.alloc(16, 7)
const sub = { endpoint: 'https://web.push.apple.com/abc', keys: { p256dh: phone.getPublicKey().toString('base64url'), auth: auth.toString('base64url') } }
/** Opens a message as a phone would (RFC 8291), with node's own crypto. */
function open(b: Uint8Array) {
  const m = Buffer.from(b), salt = m.subarray(0, 16), n = m[20], server = m.subarray(21, 21 + n), body = m.subarray(21 + n)
  const ikm = Buffer.from(hkdfSync('sha256', phone.computeSecret(server), auth, Buffer.concat([Buffer.from('WebPush: info\0'), phone.getPublicKey(), server]), 32))
  const key = Buffer.from(hkdfSync('sha256', ikm, salt, 'Content-Encoding: aes128gcm\0', 16)), iv = Buffer.from(hkdfSync('sha256', ikm, salt, 'Content-Encoding: nonce\0', 12))
  const d = createDecipheriv('aes-128-gcm', key, iv); d.setAuthTag(body.subarray(-16))
  const text = Buffer.concat([d.update(body.subarray(0, -16)), d.final()])
  expect(text.at(-1)).toBe(2)
  return text.subarray(0, -1).toString()
}
const kv = () => { const m = new Map<string, string>(); return { m, get: async (k: string, t?: string) => { const v = m.get(k) ?? null; return v && t === 'json' ? JSON.parse(v) : v }, put: async (k: string, v: string) => void m.set(k, v), delete: async (k: string) => void m.delete(k), list: async ({ prefix }: { prefix: string }) => ({ keys: [...m.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true }) } }
const env = () => ({ DB: kv(), APP: 'https://a.github.io/my-workout/', WHOOP_ID: 'i', WHOOP_SECRET: 's' })
const K = 'a'.repeat(48)
const ask = (e: unknown, path: string, body?: unknown, key = K) => worker.fetch(new Request('https://w.dev' + path, { method: body ? 'POST' : 'GET', headers: { authorization: `Bearer ${key}` }, body: body ? JSON.stringify(body) : undefined }), e)
afterEach(() => vi.unstubAllGlobals())
const plan = { sub, zone: 'Asia/Riyadh', title: 'تمريني', reminders: [{ days: [3], times: ['17:02'], text: 'وقت التمرين' }] }
describe('push', () => {
  it('seals a text that only the phone can open', async () => expect(open(await seal(sub, 'اشرب ماء'))).toBe('اشرب ماء'))
  it('knows the time in Riyadh', () => {
    const at = Date.UTC(2026, 11, 30, 14, 0, 9)
    expect(due(plan, at)).toEqual(['وقت التمرين'])
    expect(due(plan, at + 300000)).toEqual([])
    expect(due(plan, at + 86400000)).toEqual([])
  })
  it('sends once, and forgets a phone that is gone', async () => {
    const e = env(); const calls: [string, RequestInit][] = []
    vi.stubGlobal('fetch', async (u: string, o: RequestInit) => { calls.push([u, o]); return new Response(null, { status: 410 }) })
    expect((await ask(e, '/push', plan)).status).toBe(200)
    await worker.scheduled({ scheduledTime: Date.UTC(2026, 11, 30, 14, 0) }, e)
    expect(calls).toHaveLength(1)
    expect(JSON.parse(open(calls[0][1].body as Uint8Array)).body).toBe('وقت التمرين')
    const [, h, p, s, k] = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec((calls[0][1].headers as Record<string, string>).authorization)!
    const pub = await crypto.subtle.importKey('raw', Buffer.from(k, 'base64url'), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
    expect(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, Buffer.from(s, 'base64url'), Buffer.from(`${h}.${p}`))).toBe(true)
    expect([...e.DB.m.keys()].some((x) => x.startsWith('p:'))).toBe(false)
  })
  it('refuses other hosts and missing keys', async () => {
    const e = env()
    for (const endpoint of ['https://evil.com/x', 'http://web.push.apple.com/x', 'https://push.apple.com.evil.com/']) expect((await ask(e, '/push', { ...plan, sub: { ...sub, endpoint } })).status).toBe(400)
    expect((await ask(e, '/vapid', undefined, 'x')).status).toBe(401)
  })
})
it('links WHOOP and reads the day', async () => {
  const e = env()
  vi.stubGlobal('fetch', async (u: string) => {
    if (u.includes('/token')) return Response.json({ access_token: 'A', refresh_token: 'R', expires_in: 3600 })
    if (u.includes('/cycle')) return Response.json({ records: [{ start: '2026-12-30T03:00:00Z', score: { strain: 8.4, kilojoule: 4184 } }] })
    if (u.includes('/recovery')) return Response.json({ records: [{ score: { recovery_score: 71, hrv_rmssd_milli: 55.2, resting_heart_rate: 54 } }] })
    if (u.includes('/sleep')) return Response.json({ records: [{ nap: true, score: { sleep_performance_percentage: 1 } }, { nap: false, score: { sleep_performance_percentage: 88 } }] })
    return Response.json({ records: [{ sport_name: 'weightlifting', start: '2026-12-30T14:00:00Z', score: { strain: 7.123, kilojoule: 1000, average_heart_rate: 120 } }, { sport_name: 'old', start: '2026-12-28T14:00:00Z', score: null }] })
  })
  expect(await (await ask(e, '/whoop/today')).json()).toEqual({ linked: false })
  const { url } = await (await ask(e, '/whoop/start', { x: 1 })).json()
  const state = new URL(url).searchParams.get('state')
  const back = `https://w.dev/whoop/callback?code=c&state=${state}`
  expect((await worker.fetch(new Request(back), e)).status).toBe(302)
  expect((await worker.fetch(new Request(back), e)).status).toBe(400)
  expect(await (await ask(e, '/whoop/today')).json()).toMatchObject({ linked: true, recovery: 71, sleep: 88, kcal: 1000, workouts: [{ sport: 'weightlifting', strain: 7.1, kcal: 239 }] })
  expect(await (await ask(e, '/whoop/today', undefined, 'b'.repeat(48))).json()).toEqual({ linked: false })
})
