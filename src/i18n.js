import ms from './i18n-ms.json'
import ta from './i18n-ta.json'

const storageKey = 'jomkumpul-school-language'
const translations = { ms, ta }
export const languages = { en: 'English', ms: 'Bahasa Melayu', ta: 'தமிழ்' }
const savedLanguage = localStorage.getItem(storageKey)
export let language = Object.hasOwn(languages, savedLanguage) ? savedLanguage : 'en'
if (savedLanguage !== null && savedLanguage !== language) localStorage.removeItem(storageKey)
document.documentElement.lang = language

export function setLanguage(value) {
  if (!Object.hasOwn(languages, value) || value === language) return false
  language = value
  localStorage.setItem(storageKey, language)
  document.documentElement.lang = language
  return true
}

export function t(key, values = []) {
  if (key == null) return ''
  const dictionary = translations[language]
  const message = dictionary && Object.hasOwn(dictionary, key) ? dictionary[key] : key
  return message.replace(/\{(\d+)\}/g, (placeholder, index) => values[index] ?? placeholder)
}

export const locale = () => `${language}-MY`
