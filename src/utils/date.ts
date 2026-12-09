/** 日期格式化工具。 */
import { format, formatDistanceToNow } from 'date-fns'

import { getDateLocale } from '@/i18n'

/**
 * 按指定格式输出日期。
 */
export function formatDate(value: string | Date, pattern = 'MMM d, yyyy'): string {
  return format(new Date(value), pattern, { locale: getDateLocale() })
}

/**
 * 输出日期与时间的本地化文本。
 */
export function formatDateTime(value: string | Date): string {
  return format(new Date(value), 'MMM d, yyyy · HH:mm', { locale: getDateLocale() })
}

/**
 * 输出相对当前时间的描述。
 */
export function fromNow(value: string | Date): string {
  return formatDistanceToNow(new Date(value), {
    addSuffix: true,
    locale: getDateLocale(),
  })
}

/**
 * 返回当前时间的 ISO 字符串。
 */
export function isoNow(): string {
  return new Date().toISOString()
}
