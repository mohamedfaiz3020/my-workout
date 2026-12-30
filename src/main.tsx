import '@fontsource-variable/alexandria/index.css'
import '@fontsource/doto/900.css'
import '@astryxdesign/core/reset.css'
import '@astryxdesign/core/astryx.css'
import './theme/tamreeni.css'
import './app.css'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { watchUpdates } from './update'
createRoot(document.getElementById('root')!).render(<App />)
if (!__PREVIEW__ && import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('./sw.js').catch(() => {})
  void navigator.storage?.persist?.()
  watchUpdates()
}
