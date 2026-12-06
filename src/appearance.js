const themeKey = 'jomkumpul-campus-theme'
const highlightKey = 'jomkumpul-campus-highlight'
const systemTheme = matchMedia('(prefers-color-scheme: dark)')

export const themes = { system: 'Use device setting', light: 'Light', dark: 'Dark' }
export const highlights = {
  Blue: '#366ac0',
  Red: '#b6304d',
  Orange: '#ae561a',
  Green: '#287650',
  Yellow: '#a07116',
  Dark: '#495067',
  Gray: '#646b77',
  Teal: '#237f83',
  Plum: '#8053a4',
  Brown: '#865d44',
}

const savedTheme = localStorage.getItem(themeKey)
const savedHighlight = localStorage.getItem(highlightKey)
export let theme = Object.hasOwn(themes, savedTheme) ? savedTheme : 'system'
export let highlight = Object.hasOwn(highlights, savedHighlight) ? savedHighlight : 'Blue'

function applyTheme() {
  const dark = theme === 'dark' || (theme === 'system' && systemTheme.matches)
  document.documentElement.dataset.bsTheme = dark ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]').content = dark ? '#1b1d21' : '#eef2f1'
}

function applyHighlight() {
  document.documentElement.style.setProperty('--highlight', highlights[highlight])
}

export function setTheme(value) {
  if (!Object.hasOwn(themes, value)) return
  theme = value
  localStorage.setItem(themeKey, value)
  applyTheme()
}

export function toggleTheme() {
  setTheme(document.documentElement.dataset.bsTheme === 'dark' ? 'light' : 'dark')
}

export function setHighlight(value) {
  if (!Object.hasOwn(highlights, value)) return
  highlight = value
  localStorage.setItem(highlightKey, value)
  applyHighlight()
}

systemTheme.addEventListener('change', applyTheme)
applyTheme()
applyHighlight()
