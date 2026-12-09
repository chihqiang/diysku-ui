import { describe, expect, it } from 'vitest'

import { products } from '@/mocks/seed/products'
import { shopSettings } from '@/mocks/seed/shop'
import type { CartItem } from '@/types'
import { Currency, ShippingMethod } from '@/types'
import {
  calculateCartTotals,
  calculateUnitPrice,
  findCoupon,
  findPackage,
  findQuantityTier,
  findVariant,
  applyQuantityTier,
  getDefaultOptions,
  getOptionSelection,
} from '@/utils/pricing'

const product = products.find((item) => item.slug === 'classic-cotton-tee')!

function makeItem(overrides: Partial<CartItem> = {}): CartItem {
  return {
    id: 'cart_test',
    productId: product.id,
    productSlug: product.slug,
    productName: product.name,
    imageUrl: product.images[0] ?? '',
    quantity: 2,
    currency: Currency.USD,
    options: [],
    stageCount: 1,
    pricing: {
      basePrice: 2900,
      optionsPrice: 0,
      printingPrice: 0,
      designPrice: 0,
      unitPrice: 2900,
    },
    addedAt: new Date().toISOString(),
    ...overrides,
  }
}

describe('product pricing', () => {
  it('adds option and printing surcharges to the base price', () => {
    const selection = { ...getDefaultOptions(product), size: 'xl' }
    const options = getOptionSelection(product, selection)
    expect(calculateUnitPrice(product, options, 'embroidery')).toBe(2900 + 200 + 800)
  })

  it('keeps the base price when no optional extras are selected', () => {
    const options = getOptionSelection(product, getDefaultOptions(product))
    expect(calculateUnitPrice(product, options, 'dtg')).toBe(2900)
  })

  it('uses the absolute price of a matching variant', () => {
    const selection = { ...getDefaultOptions(product), size: 'm', fit: 'oversized' }
    const variant = findVariant(product, selection)
    const options = getOptionSelection(product, selection)
    expect(variant?.sku).toBe('CT-M-OVS')
    expect(calculateUnitPrice(product, options, 'embroidery')).toBe(3200 + 800)
  })

  it('keeps unavailable variants resolved so the UI can block them', () => {
    const selection = { ...getDefaultOptions(product), size: 'xl', fit: 'oversized' }
    expect(findVariant(product, selection)?.available).toBe(false)
  })

  it('applies quantity tiers to the unit price', () => {
    const options = getOptionSelection(product, getDefaultOptions(product))
    expect(calculateUnitPrice(product, options, 'dtg', 0, 1)).toBe(2900)
    expect(calculateUnitPrice(product, options, 'dtg', 0, 6)).toBe(2755)
    expect(calculateUnitPrice(product, options, 'dtg', 0, 12)).toBe(2610)
  })

  it('adds the price of every selected printing method', () => {
    const options = getOptionSelection(product, getDefaultOptions(product))
    expect(calculateUnitPrice(product, options, ['dtg', 'embroidery'])).toBe(2900 + 800)
    expect(calculateUnitPrice(product, options, ['dtg'])).toBe(2900)
  })

  it('uses the fixed package price at the matching quantity', () => {
    const options = getOptionSelection(product, getDefaultOptions(product))
    expect(findPackage(product, 3)?.totalPrice).toBe(7500)
    expect(calculateUnitPrice(product, options, [], 0, 3)).toBe(2500)
    expect(calculateUnitPrice(product, options, ['embroidery'], 0, 3)).toBe(3300)
    expect(calculateUnitPrice(product, options, [], 0, 5)).toBe(2300)
  })

  it('selects the highest matching quantity tier', () => {
    expect(findQuantityTier(product.quantityTiers, 4)).toBeUndefined()
    expect(findQuantityTier(product.quantityTiers, 5)?.discountPercent).toBe(5)
    expect(findQuantityTier(product.quantityTiers, 12)?.discountPercent).toBe(10)
    expect(applyQuantityTier(3200, findQuantityTier(product.quantityTiers, 5))).toBe(3040)
  })
})

describe('cart totals', () => {
  it('calculates subtotal, flat shipping and tax', () => {
    const totals = calculateCartTotals({
      items: [makeItem()],
      settings: shopSettings,
      shippingMethod: ShippingMethod.Standard,
    })

    expect(totals.itemCount).toBe(2)
    expect(totals.subtotal).toBe(5800)
    expect(totals.shipping).toBe(695)
    expect(totals.tax).toBe(464)
    expect(totals.total).toBe(6959)
  })

  it('applies a percentage coupon before tax and shipping rules', () => {
    const coupon = findCoupon('WELCOME10', 5800)
    const totals = calculateCartTotals({
      items: [makeItem()],
      settings: shopSettings,
      coupon,
      shippingMethod: ShippingMethod.Standard,
    })

    expect(coupon?.code).toBe('WELCOME10')
    expect(totals.discount).toBe(580)
    expect(totals.tax).toBe(418)
    expect(totals.total).toBe(5800 - 580 + 695 + 418)
  })

  it('gives free standard shipping once the threshold is met', () => {
    const totals = calculateCartTotals({
      items: [makeItem({ quantity: 5 })],
      settings: shopSettings,
      shippingMethod: ShippingMethod.Standard,
    })

    expect(totals.subtotal).toBe(14500)
    expect(totals.shipping).toBe(0)
  })

  it('rejects coupons below their minimum subtotal', () => {
    expect(findCoupon('STUDIO20', 5000)).toBeUndefined()
    expect(findCoupon('STUDIO20', 20000)?.type).toBe('percentage')
  })
})
