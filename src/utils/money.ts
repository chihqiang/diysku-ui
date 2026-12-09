/** 金额格式化与解析工具。 */
import { Currency } from '@/types/enums'

const localeForCurrency: Record<Currency, string> = {
  [Currency.USD]: 'en-US',
  [Currency.EUR]: 'de-DE',
  [Currency.GBP]: 'en-GB',
  [Currency.CNY]: 'zh-CN',
}

/**
 * 按币种格式化金额。
 */
export function formatMoney(amount: number, currency: Currency = Currency.USD): string {
  return new Intl.NumberFormat(localeForCurrency[currency], {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount / 100)
}

/**
 * 以精简格式显示金额。
 */
export function formatCompactMoney(amount: number, currency: Currency): string {
  return new Intl.NumberFormat(localeForCurrency[currency], {
    style: 'currency',
    currency,
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(amount / 100)
}

/**
 * 把用户输入的金额解析为最小货币单位。
 */
export function parseMoneyInput(value: string): number {
  const parsed = Number.parseFloat(value.replace(/[^0-9.-]/g, ''))
  return Number.isFinite(parsed) ? Math.round(parsed * 100) : 0
}

/**
 * 把最小货币单位转换为整数金额。
 */
export function toMajorUnits(amount: number): number {
  return Math.round(amount) / 100
}
