import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { messages } from '../locales/messages'

export const useLocaleStore = defineStore('locale', () => {
  const saved = localStorage.getItem('sim_monit_locale')
  const locale = ref(saved === 'en' ? 'en' : 'id')

  const isEn = computed(() => locale.value === 'en')
  const isId = computed(() => locale.value === 'id')
  const dateLocale = computed(() => (locale.value === 'en' ? 'en-US' : 'id-ID'))

  function setLocale(lang) {
    const next = lang === 'en' ? 'en' : 'id'
    locale.value = next
    localStorage.setItem('sim_monit_locale', next)
    document.documentElement.lang = next
  }

  function toggleLocale() {
    setLocale(locale.value === 'id' ? 'en' : 'id')
  }

  function t(path, params = {}) {
    const parts = path.split('.')
    let val = messages[locale.value]
    for (const p of parts) {
      val = val?.[p]
    }
    if (val === undefined) {
      let fallback = messages.id
      for (const p of parts) {
        fallback = fallback?.[p]
      }
      val = fallback ?? path
    }
    if (typeof val === 'string' && params) {
      for (const [k, v] of Object.entries(params)) {
        val = val.replaceAll(`{${k}}`, String(v))
      }
    }
    return val
  }

  // Initialize html lang attribute
  document.documentElement.lang = locale.value

  return {
    locale,
    isEn,
    isId,
    dateLocale,
    setLocale,
    toggleLocale,
    t,
  }
})
