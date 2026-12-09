import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import { products } from '@/mocks/seed/products'
import { shopSettings } from '@/mocks/seed/shop'
import { useCartStore } from '@/stores/cart'
import { useShopStore } from '@/stores/shop'
import { ShippingMethod } from '@/types'
import { getDefaultOptions } from '@/utils/pricing'

const product = products.find((item) => item.slug === 'classic-cotton-tee')!

describe('cart store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    const shop = useShopStore()
    shop.settings = structuredClone(shopSettings)
  })

  it('adds an item and merges duplicates', () => {
    const cart = useCartStore()
    cart.addItem({ product, selection: getDefaultOptions(product), quantity: 1 })
    cart.addItem({ product, selection: getDefaultOptions(product), quantity: 1 })

    expect(cart.items).toHaveLength(1)
    expect(cart.items[0]?.quantity).toBe(2)
    expect(cart.totalQuantity).toBe(2)
    expect(cart.totals.subtotal).toBe(5800)
  })

  it('recalculates the unit price when quantity crosses a tier', () => {
    const cart = useCartStore()
    cart.addItem({ product, selection: getDefaultOptions(product), quantity: 6 })
    expect(cart.items[0]?.pricing.unitPrice).toBe(2755)

    cart.updateQuantity(cart.items[0]!.id, 12)
    expect(cart.items[0]?.pricing.unitPrice).toBe(2610)
    expect(cart.totals.subtotal).toBe(31320)
  })

  it('stores multiple printing methods with the summed price', () => {
    const cart = useCartStore()
    cart.addItem({
      product,
      selection: getDefaultOptions(product),
      printingIds: ['dtg', 'embroidery'],
      quantity: 1,
    })

    expect(cart.items[0]?.printingNames).toEqual(['Direct-to-garment', 'Chest embroidery'])
    expect(cart.items[0]?.pricing.printingPrice).toBe(800)
    expect(cart.items[0]?.pricing.unitPrice).toBe(3700)
  })

  it('recalculates package and non-package prices when quantity changes', () => {
    const cart = useCartStore()
    cart.addItem({ product, selection: getDefaultOptions(product), quantity: 3 })
    expect(cart.items[0]?.pricing.unitPrice).toBe(2500)

    cart.updateQuantity(cart.items[0]!.id, 4)
    expect(cart.items[0]?.pricing.unitPrice).toBe(2900)

    cart.updateQuantity(cart.items[0]!.id, 5)
    expect(cart.items[0]?.pricing.unitPrice).toBe(2300)
  })

  it('applies and removes a valid coupon', () => {
    const cart = useCartStore()
    cart.addItem({ product, selection: getDefaultOptions(product), quantity: 1 })

    expect(cart.applyCoupon('welcome10')).toBe(true)
    expect(cart.couponCode).toBe('WELCOME10')
    expect(cart.totals.discount).toBe(290)

    cart.removeCoupon()
    expect(cart.couponCode).toBe('')
    expect(cart.totals.discount).toBe(0)
  })

  it('updates quantity, shipping and clears the bag', () => {
    const cart = useCartStore()
    cart.addItem({ product, selection: getDefaultOptions(product), quantity: 1 })
    cart.updateQuantity(cart.items[0]!.id, 4)
    expect(cart.items[0]?.quantity).toBe(4)

    cart.setShippingMethod(ShippingMethod.Express)
    expect(cart.totals.shipping).toBe(1495)

    cart.clear()
    expect(cart.isEmpty).toBe(true)
    expect(cart.totals.total).toBe(0)
  })
})
