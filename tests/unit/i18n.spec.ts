import { describe, expect, it } from 'vitest'

import en from '@/i18n/locales/en'
import zhCN from '@/i18n/locales/zh-CN'

function flattenKeys(value: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(value).flatMap(([key, entry]) => {
    const path = prefix ? `${prefix}.${key}` : key
    return entry && typeof entry === 'object' && !Array.isArray(entry)
      ? flattenKeys(entry as Record<string, unknown>, path)
      : [path]
  })
}

describe('locale messages', () => {
  it('ships the same keys in English and Chinese', () => {
    const enKeys = flattenKeys(en).sort()
    const zhKeys = flattenKeys(zhCN).sort()

    expect(zhKeys).toEqual(enKeys)
    expect(enKeys.length).toBeGreaterThan(300)
  })

  it('keeps common navigation translations distinct', () => {
    expect(en.nav.shop).toBe('Shop')
    expect(zhCN.nav.shop).toBe('商城')
    expect(en.common.addToBag).toBe('Add to bag')
    expect(zhCN.common.addToBag).toBe('加入购物袋')
  })
})
