import { describe, expect, it } from 'vitest'

import { localizeClipart, localizeProduct, localizeTemplate } from '@/mocks/localization'
import { designTemplates, cliparts } from '@/mocks/seed/catalog'
import { products } from '@/mocks/seed/products'
import { Locale } from '@/types'

describe('catalog localization', () => {
  it('localizes product copy, tags, options and print methods', () => {
    const source = products.find((product) => product.id === 'prod-classic-tee')!
    const localized = localizeProduct(source, Locale.Chinese)

    expect(localized.name).toBe('经典纯棉 T 恤')
    expect(localized.tagline).toBe('每周都会想穿的那一件。')
    expect(localized.specs[0]?.label).toBe('面料')
    expect(localized.options.find((option) => option.id === 'fit')?.values[0]?.label).toBe('标准')
    expect(localized.printings[0]?.name).toBe('直喷印花')
    expect(localized.tags).toContain('畅销')
    expect(source.name).toBe('Classic Cotton Tee')
  })

  it('localizes templates and cliparts without mutating seed data', () => {
    const template = designTemplates.find((item) => item.id === 'tpl-sunday-club')!
    const clipart = cliparts.find((item) => item.id === 'clip-star')!

    expect(localizeTemplate(template, Locale.Chinese).name).toBe('周日俱乐部')
    expect(localizeClipart(clipart, Locale.Chinese).name).toBe('五角星')
    expect(template.name).toBe('Sunday Club')
  })

  it('keeps source copy for English requests', () => {
    const source = products.find((product) => product.id === 'prod-classic-tee')!
    expect(localizeProduct(source, Locale.English).name).toBe('Classic Cotton Tee')
  })
})
