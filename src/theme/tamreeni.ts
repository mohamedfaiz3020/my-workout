import { defineTheme } from '@astryxdesign/core/theme'
import { neutralTheme } from '@astryxdesign/theme-neutral'

/** Meta's neutral Astryx theme, turned to near-black with a teal light and pill shapes. */
export const tamreeniTheme = defineTheme({
  name: 'tamreeni',
  extends: neutralTheme,
  typography: {
    body: { family: 'Alexandria Variable', fallbacks: '-apple-system, "SF Arabic", sans-serif' },
    heading: { family: 'Alexandria Variable', fallbacks: '-apple-system, "SF Arabic", sans-serif' },
  },
  tokens: {
    '--color-background-body': ['#eceff0', '#050707'],
    '--color-background-surface': ['#ffffff', '#0c1112'],
    '--color-background-card': ['#ffffff', '#0e1415'],
    '--color-background-popover': ['#ffffff', '#12191a'],
    '--color-background-muted': ['#e4eaeb', '#182122'],
    '--color-accent': ['#0a6373', '#7fe0ee'],
    '--color-on-accent': ['#ffffff', '#041416'],
    '--color-accent-muted': ['#d3ebef', '#10343a'],
    '--color-border': ['#dde4e5', '#1c2627'],
    '--color-border-control': ['#7f8f92', '#5f7174'],
    '--color-text-primary': ['#0a0f10', '#f3f8f8'],
    '--color-text-secondary': ['#4f5f62', '#9badb0'],
    '--color-text-accent': ['#0a6373', '#7fe0ee'],
    '--color-track': ['#d7dfe0', '#1f2a2b'],
    '--radius-element': '16px',
    '--radius-container': '28px',
    '--size-element-sm': '36px',
    '--size-element-md': '44px',
    '--size-element-lg': '52px',
  },
  components: {
    card: { base: { borderColor: 'transparent', padding: '20px' } },
    button: { base: { borderRadius: '999px' } },
  },
})
