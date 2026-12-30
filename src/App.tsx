import { useEffect, useState } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Icon } from '@astryxdesign/core/Icon'
import { InternationalizationProvider } from '@astryxdesign/core/i18n'
import { Theme } from '@astryxdesign/core/theme'
import ar from '@astryxdesign/core/locales/ar-SA.generated.js'
import { tamreeniTheme } from './theme/tamreeni.js'
import { CalendarDays, ChartNoAxesColumn, Dumbbell, Settings as Gear, Utensils } from 'lucide-react'
import { Food } from './Food'
import { History } from './History'
import { Plan } from './Plan'
import { Settings } from './Settings'
import { saveFailed, useStore } from './store'
import { Today } from './Today'
import { L, Snack } from './ui'
import { dayKey } from './logic'

export function App() {
  const s = useStore()
  const [tab, setTab] = useState('today')
  const [day, setDay] = useState(dayKey())
  useEffect(() => { document.documentElement.lang = s.lang; document.documentElement.dir = s.lang === 'ar' ? 'rtl' : 'ltr'; document.title = L('تمريني', 'Tamreeni') }, [s.lang])
  useEffect(() => {
    const dark = matchMedia('(prefers-color-scheme: dark)')
    const paint = () => document.documentElement.classList.toggle('light', s.mode === 'light' || (s.mode === 'system' && !dark.matches))
    paint()
    dark.addEventListener('change', paint)
    return () => dark.removeEventListener('change', paint)
  }, [s.mode])
  // A new day starts by itself when the app is opened again.
  useEffect(() => {
    const look = () => setDay(dayKey())
    document.addEventListener('visibilitychange', look)
    const id = setInterval(look, 60_000)
    return () => { document.removeEventListener('visibilitychange', look); clearInterval(id) }
  }, [])
  const go = (t: string) => { setTab(t); scrollTo(0, 0) }
  const tabs = [['today', L('اليوم', 'Today'), Dumbbell], ['plan', L('جدولي', 'Plan'), CalendarDays], ['food', L('الأكل', 'Food'), Utensils], ['progress', L('التقدم', 'Progress'), ChartNoAxesColumn], ['settings', L('الإعدادات', 'Settings'), Gear]] as const
  return (
    <Theme theme={tamreeniTheme} mode={s.mode}>
      <InternationalizationProvider locale={s.lang === 'ar' ? 'ar-SA' : 'en'} messages={{ 'ar-SA': ar }}>
        <main className="page" key={day}>
          {saveFailed && <Banner status="error" title={L('ما قدرت أحفظ على الجوال. خذ نسخة احتياطية من الإعدادات.', 'Could not save on this phone. Make a backup in Settings.')} />}
          {tab === 'today' && <Today go={go} />}
          {tab === 'plan' && <Plan />}
          {tab === 'food' && <Food />}
          {tab === 'progress' && <History />}
          {tab === 'settings' && <Settings />}
        </main>
        <nav className="tabs" aria-label={L('التنقل', 'Navigation')}><div>
          {tabs.map(([id, name, icon]) => <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}><Icon icon={icon} color="inherit" /><span>{name}</span></button>)}
        </div></nav>
        <Snack />
      </InternationalizationProvider>
    </Theme>
  )
}
