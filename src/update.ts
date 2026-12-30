/** Brings a new version to an app that stays open for days. Saved data is not touched. */
const main = () => document.querySelector<HTMLScriptElement>('script[type=module][src*="/index-"], script[type=module][src*="assets/index-"]')?.getAttribute('src')?.split('/').pop()
let waiting = false
const calm = () => !document.querySelector('dialog[open]') && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName ?? '')
async function look() {
  if (document.visibilityState !== 'visible') return
  if (!waiting) {
    try {
      const page = await fetch('./index.html', { cache: 'no-store' })
      const name = page.ok ? /assets\/(index-[\w-]+\.js)/.exec(await page.text())?.[1] : null
      waiting = !!name && !!main() && name !== main()
    } catch { return }
  }
  // Never in the middle of a workout or while something is typed: it waits for the next look.
  if (waiting && calm()) location.reload()
}
export function watchUpdates() {
  document.addEventListener('visibilitychange', () => void look())
  setInterval(() => void look(), 60_000)
  // A file of the old version that is gone from the server.
  addEventListener('vite:preloadError', () => { if (!sessionStorage.getItem('again')) { sessionStorage.setItem('again', '1'); location.reload() } })
}
