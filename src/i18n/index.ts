/** 国际化配置与语言工具。 */
import { enUS, zhCN as zhCNDate } from 'date-fns/locale'
import type { Locale as DateFnsLocale } from 'date-fns'
import { createI18n } from 'vue-i18n'

import { Locale } from '@/types/enums'
import en from './locales/en'
import zhCN from './locales/zh-CN'

const STORAGE_KEY = 'diysku:locale'

export const availableLocales = [
  { value: Locale.English, label: 'English', short: 'EN' },
  { value: Locale.Chinese, label: '中文', short: '中文' },
] as const

/**
 * 校验字符串是否为支持的语言。
 */
function isLocale(value: string | null): value is Locale {
  return value === Locale.English || value === Locale.Chinese
}

/**
 * 根据本地存储与浏览器设置推断语言。
 */
function detectLocale(): Locale {
  if (typeof window === 'undefined') return Locale.English
  const stored = window.localStorage.getItem(STORAGE_KEY)
  if (isLocale(stored)) return stored
  return window.navigator.language.toLowerCase().startsWith('zh') ? Locale.Chinese : Locale.English
}

const initialLocale = detectLocale()

export const i18n = createI18n({
  legacy: false,
  locale: initialLocale,
  fallbackLocale: Locale.English,
  messages: {
    [Locale.English]: en,
    [Locale.Chinese]: zhCN,
  },
  missingWarn: false,
  fallbackWarn: false,
})

/**
 * 读取当前界面语言。
 */
export function getLocale(): Locale {
  return i18n.global.locale.value as Locale
}

/**
 * 切换界面语言。
 */
export function setLocale(locale: Locale): void {
  i18n.global.locale.value = locale
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, locale)
    document.documentElement.lang = locale
  }
}

/**
 * 获取当前语言对应的日期本地化配置。
 */
export function getDateLocale(): DateFnsLocale {
  return getLocale() === Locale.Chinese ? zhCNDate : enUS
}

if (typeof document !== 'undefined') {
  document.documentElement.lang = initialLocale
}

export default i18n
