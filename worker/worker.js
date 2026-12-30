/**
 * The free server of Tamreeni, for a Cloudflare Worker: notifications at set times, and WHOOP.
 * Binding:   DB (KV namespace)
 * Variables: APP (address of the app, e.g. https://my-workout-cyan.vercel.app/)
 *            WHOOP_ID, WHOOP_SECRET (secrets, only for WHOOP)
 * Trigger:   cron "* /5 * * * *" without the space
 * Every phone has a random key. It is stored only as a hash, and it opens only its own record.
 */
const API = 'https://api.prod.whoop.com'
const PUSH_HOSTS = /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/
const enc = new TextEncoder()
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const un64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
const join = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length } return o }
const hash = async (s) => b64(await crypto.subtle.digest('SHA-256', enc.encode(s)))

async function vapid(env) {
  const saved = await env.DB.get('vapid', 'json')
  if (saved) return saved
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  const made = { pub: b64(await crypto.subtle.exportKey('raw', pair.publicKey)), key: await crypto.subtle.exportKey('jwk', pair.privateKey) }
  await env.DB.put('vapid', JSON.stringify(made))
  return made
}
async function hkdf(salt, ikm, info, size) {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, size * 8))
}
/** RFC 8291: the text is sealed so that only the phone can read it. */
export async function seal(sub, text) {
  const theirs = un64(sub.keys.p256dh)
  const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])
  const ours = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey))
  const open = await crypto.subtle.importKey('raw', theirs, { name: 'ECDH', namedCurve: 'P-256' }, false, [])
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: open }, pair.privateKey, 256))
  const ikm = await hkdf(un64(sub.keys.auth), secret, join(enc.encode('WebPush: info\0'), theirs, ours), 32)
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const key = await crypto.subtle.importKey('raw', await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt'])
  const iv = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12)
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, join(enc.encode(text), new Uint8Array([2]))))
  return join(salt, new Uint8Array([0, 0, 16, 0, ours.length]), ours, body)
}
async function send(env, sub, message) {
  const v = await vapid(env)
  const url = new URL(sub.endpoint)
  const part = (o) => b64(enc.encode(JSON.stringify(o)))
  const head = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: url.origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: env.APP })}`
  const key = await crypto.subtle.importKey('jwk', v.key, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  const sign = b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(head)))
  return fetch(sub.endpoint, {
    method: 'POST',
    headers: { authorization: `vapid t=${head}.${sign}, k=${v.pub}`, 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '1800', urgency: 'high' },
    body: await seal(sub, JSON.stringify(message)),
  })
}

/** The reminders of one phone that fall into the five minutes that start at `at`. */
export function due(record, at) {
  const slot = Math.floor(at / 300000) * 300000
  const out = []
  for (let m = 0; m < 5; m++) {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: record.zone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(slot + m * 60000).map((x) => [x.type, x.value]))
    const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday)
    for (const r of record.reminders) if (r.days.includes(day) && r.times.includes(`${p.hour}:${p.minute}`)) out.push(r.text)
  }
  return out
}
function checkPush(b) {
  const url = new URL(b.sub.endpoint)
  if (url.protocol !== 'https:' || !PUSH_HOSTS.test(url.hostname)) throw new Error('push host')
  if (un64(b.sub.keys.p256dh).length !== 65 || un64(b.sub.keys.auth).length !== 16) throw new Error('push keys')
  new Intl.DateTimeFormat('en', { timeZone: b.zone })
  const reminders = b.reminders.slice(0, 20).map((r) => ({
    days: r.days.filter((d) => Number.isInteger(d) && d >= 0 && d < 7), times: r.times.filter((t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t)).slice(0, 24), text: String(r.text).slice(0, 120),
  }))
  return { sub: { endpoint: url.href, keys: { p256dh: b.sub.keys.p256dh, auth: b.sub.keys.auth } }, zone: b.zone, title: String(b.title).slice(0, 40), reminders }
}

async function token(env, fields) {
  const r = await fetch(`${API}/oauth/oauth2/token`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: env.WHOOP_ID, client_secret: env.WHOOP_SECRET, ...fields }) })
  if (!r.ok) return null
  const t = await r.json()
  return { access: t.access_token, refresh: t.refresh_token, until: Date.now() + (t.expires_in - 120) * 1000 }
}
async function whoopToday(env, id) {
  let t = await env.DB.get(`w:${id}`, 'json')
  if (!t) return { linked: false }
  if (t.until < Date.now()) {
    t = await token(env, { grant_type: 'refresh_token', refresh_token: t.refresh, scope: 'offline' })
    if (!t) return { linked: false }
    await env.DB.put(`w:${id}`, JSON.stringify(t))
  }
  const read = async (path) => {
    const r = await fetch(`${API}/developer/v2/${path}`, { headers: { authorization: `Bearer ${t.access}` } })
    if (!r.ok) throw new Error(`whoop ${r.status}`)
    return (await r.json()).records ?? []
  }
  const [cycles, recovery, sleep, workouts] = await Promise.all([read('cycle?limit=1'), read('recovery?limit=1'), read('activity/sleep?limit=5'), read('activity/workout?limit=5')])
  const kcal = (k) => (k == null ? null : Math.round(k / 4.184))
  const c = cycles[0]
  return {
    linked: true, strain: c?.score?.strain ?? null, kcal: kcal(c?.score?.kilojoule),
    recovery: recovery[0]?.score?.recovery_score ?? null, hrv: recovery[0]?.score?.hrv_rmssd_milli ?? null, rhr: recovery[0]?.score?.resting_heart_rate ?? null,
    sleep: sleep.find((s) => !s.nap)?.score?.sleep_performance_percentage ?? null,
    workouts: workouts.filter((w) => c && w.start >= c.start).map((w) => ({ sport: w.sport_name, start: w.start, strain: w.score ? Math.round(w.score.strain * 10) / 10 : null, kcal: kcal(w.score?.kilojoule), avg: w.score?.average_heart_rate ?? null })),
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const app = new URL(env.APP)
    const headers = { 'access-control-allow-origin': app.origin, 'access-control-allow-headers': 'authorization,content-type', 'access-control-allow-methods': 'GET,POST', vary: 'origin', 'cache-control': 'no-store' }
    const reply = (body, status = 200) => Response.json(body, { status, headers })
    if (request.method === 'OPTIONS') return new Response(null, { headers })
    try {
      if (url.pathname === '/whoop/callback') {
        const state = url.searchParams.get('state') ?? ''
        const id = /^[0-9a-f]{32}$/.test(state) ? await env.DB.get(`s:${state}`) : null
        const code = url.searchParams.get('code')
        if (!id || !code) return new Response('انتهت صلاحية الرابط. ارجع للتطبيق وحاول مرة ثانية.', { status: 400, headers: { 'content-type': 'text/plain; charset=utf-8' } })
        await env.DB.delete(`s:${state}`)
        const t = await token(env, { grant_type: 'authorization_code', code, redirect_uri: `${url.origin}/whoop/callback` })
        if (!t) return new Response('WHOOP رفض الربط. تأكد من المفاتيح ورابط الرجوع.', { status: 502, headers: { 'content-type': 'text/plain; charset=utf-8' } })
        await env.DB.put(`w:${id}`, JSON.stringify(t))
        return Response.redirect(app.href, 302)
      }
      const key = /^Bearer ([0-9a-f]{48})$/.exec(request.headers.get('authorization') ?? '')?.[1]
      if (!key) return reply({ error: 'key' }, 401)
      const id = await hash(key)
      const body = request.method === 'POST' ? JSON.parse((await request.text()).slice(0, 20000)) : null
      switch (`${request.method} ${url.pathname}`) {
        case 'GET /vapid': return reply({ key: (await vapid(env)).pub })
        case 'POST /push': await env.DB.put(`p:${id}`, JSON.stringify(checkPush(body))); return reply({ ok: true })
        case 'POST /push/test': {
          const r = await env.DB.get(`p:${id}`, 'json')
          if (!r) return reply({ error: 'none' }, 404)
          const sent = await send(env, r.sub, { title: r.title, body: '✓', tag: 'test' })
          return reply({ ok: sent.ok }, sent.ok ? 200 : 502)
        }
        case 'POST /whoop/start': {
          if (!env.WHOOP_ID || !env.WHOOP_SECRET) return reply({ error: 'whoop keys' }, 501)
          const state = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('')
          await env.DB.put(`s:${state}`, id, { expirationTtl: 600 })
          return reply({ url: `${API}/oauth/oauth2/auth?${new URLSearchParams({ response_type: 'code', client_id: env.WHOOP_ID, redirect_uri: `${url.origin}/whoop/callback`, scope: 'offline read:recovery read:cycles read:sleep read:workout', state })}` })
        }
        case 'GET /whoop/today': return reply(await whoopToday(env, id))
        default: return reply({ error: 'not found' }, 404)
      }
    } catch (error) {
      console.log(String(error))
      return reply({ error: 'failed' }, 400)
    }
  },
  async scheduled(event, env) {
    for (let cursor; ;) {
      const list = await env.DB.list({ prefix: 'p:', cursor })
      await Promise.all(list.keys.map(async ({ name }) => {
        const r = await env.DB.get(name, 'json')
        for (const text of r ? due(r, event.scheduledTime) : []) {
          const sent = await send(env, r.sub, { title: r.title, body: text, tag: text })
          if (sent.status === 404 || sent.status === 410) { await env.DB.delete(name); break }
        }
      }))
      if (list.list_complete) break
      cursor = list.cursor
    }
  },
}
