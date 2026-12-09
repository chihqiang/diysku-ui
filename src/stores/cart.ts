/** 购物车状态仓库。 */
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import type { CartItem, CartTotals, Coupon, DesignReference, Product, ShopSettings } from '@/types'
import { Currency, ShippingMethod } from '@/types'
import {
  calculateCartTotals,
  applyQuantityTier,
  calculateUnitPrice,
  findCoupon,
  findQuantityTier,
  getOptionSelection,
} from '@/utils/pricing'
import { createId } from '@/utils/id'
import { useShopStore } from './shop'

const fallbackSettings: ShopSettings = {
  shopName: 'DIYSKU Studio',
  tagline: '',
  description: '',
  supportEmail: '',
  phone: '',
  currency: Currency.USD,
  locale: 'en' as ShopSettings['locale'],
  freeShippingThreshold: Number.POSITIVE_INFINITY,
  taxRate: 0,
  shippingRates: [],
  announcement: '',
  social: { instagram: '', pinterest: '', tiktok: '', youtube: '' },
}

export interface AddToCartPayload {
  product: Product
  selection: Record<string, string>
  printingId?: string
  printingIds?: string[]
  design?: DesignReference
  designPrice?: number
  quantity?: number
}

/**
 * 生成规格组合的唯一签名。
 */
function optionSignature(
  item: Pick<CartItem, 'options' | 'printingName' | 'printingNames' | 'design'>,
): string {
  return [
    ...item.options.map((option) => `${option.optionId}:${option.valueId}`),
    item.printingNames?.join(',') ?? item.printingName ?? '',
    item.design?.id ?? '',
  ].join('|')
}

export const useCartStore = defineStore(
  'cart',
  () => {
    const items = ref<CartItem[]>([])
    const couponCode = ref('')
    const couponError = ref('')
    const shippingMethod = ref(ShippingMethod.Standard)

    const shop = useShopStore()
    const settings = computed(() => shop.settings ?? fallbackSettings)
    const coupon = computed<Coupon | null>(() => {
      if (!couponCode.value) return null
      return findCoupon(couponCode.value, subtotal.value) ?? null
    })
    const subtotal = computed(() =>
      items.value.reduce((sum, item) => sum + item.pricing.unitPrice * item.quantity, 0),
    )
    const totals = computed<CartTotals>(() =>
      calculateCartTotals({
        items: items.value,
        settings: settings.value,
        coupon: coupon.value,
        shippingMethod: shippingMethod.value,
      }),
    )
    const totalQuantity = computed(() =>
      items.value.reduce((count, item) => count + item.quantity, 0),
    )
    const isEmpty = computed(() => items.value.length === 0)

    /**
     * 将商品及所选规格加入购物车。
     */
    function addItem(payload: AddToCartPayload): CartItem {
      const {
        product,
        selection,
        printingId,
        printingIds,
        design,
        designPrice = 0,
        quantity = 1,
      } = payload
      const options = getOptionSelection(product, selection)
      const ids = printingIds ?? (printingId ? [printingId] : [])
      const printings = product.printings.filter((candidate) => ids.includes(candidate.id))
      const printingNames = printings.map((printing) => printing.name)
      const beforeTierUnitPrice = calculateUnitPrice(product, options, ids, designPrice)
      const unitPrice = calculateUnitPrice(product, options, ids, designPrice, quantity)
      const candidate: CartItem = {
        id: createId('cart'),
        productId: product.id,
        productSlug: product.slug,
        productName: product.name,
        imageUrl: design?.thumbnail || product.images[0] || '',
        quantity: Math.max(1, quantity),
        currency: settings.value.currency,
        options,
        printingName: printingNames.join(' + '),
        printingNames,
        printingIds: ids,
        design,
        stageCount: design?.stageCount ?? product.stages.length,
        pricing: {
          basePrice: product.basePrice,
          optionsPrice: options.reduce((sum, option) => sum + option.priceDelta, 0),
          printingPrice: printings.reduce((sum, printing) => sum + printing.price, 0),
          designPrice,
          unitPrice,
          beforeTierUnitPrice,
          normalUnitPrice: beforeTierUnitPrice,
          quantityTiers: product.quantityTiers,
          packages: product.packages,
        },
        addedAt: new Date().toISOString(),
      }

      const signature = optionSignature(candidate)
      const existing = items.value.find(
        (item) => item.productId === candidate.productId && optionSignature(item) === signature,
      )
      if (existing) {
        existing.quantity += candidate.quantity
        existing.quantity = Math.min(99, existing.quantity)
        recalculateQuantityPrice(existing)
        return existing
      }
      items.value.push(candidate)
      return candidate
    }

    /**
     * 从购物车中移除商品。
     */
    function removeItem(id: string): void {
      items.value = items.value.filter((item) => item.id !== id)
    }

    /**
     * 按数量重新计算购物车项的单价。
     */
    function recalculateQuantityPrice(item: CartItem): void {
      const normal =
        item.pricing.normalUnitPrice ?? item.pricing.beforeTierUnitPrice ?? item.pricing.unitPrice
      const pkg = item.pricing.packages?.find((entry) => entry.quantity === item.quantity)
      item.pricing.normalUnitPrice = normal
      item.pricing.beforeTierUnitPrice = normal
      item.pricing.unitPrice = pkg
        ? Math.round(
            pkg.totalPrice / item.quantity + item.pricing.printingPrice + item.pricing.designPrice,
          )
        : applyQuantityTier(normal, findQuantityTier(item.pricing.quantityTiers, item.quantity))
    }

    /**
     * 修改购物车项的数量。
     */
    function updateQuantity(id: string, quantity: number): void {
      const item = items.value.find((candidate) => candidate.id === id)
      if (!item) return
      item.quantity = Math.min(99, Math.max(1, Math.round(quantity)))
      recalculateQuantityPrice(item)
    }

    /**
     * 清空购物车。
     */
    function clear(): void {
      items.value = []
      couponCode.value = ''
      couponError.value = ''
      shippingMethod.value = ShippingMethod.Standard
    }

    /**
     * 应用输入的优惠码并刷新金额。
     */
    function applyCoupon(code: string): boolean {
      const normalized = code.trim().toUpperCase()
      couponError.value = ''
      if (!normalized) {
        couponCode.value = ''
        return false
      }
      const match = findCoupon(normalized, subtotal.value)
      if (!match) {
        couponCode.value = ''
        couponError.value = 'That code is not valid for this order.'
        return false
      }
      couponCode.value = normalized
      return true
    }

    /**
     * 移除已应用的优惠码。
     */
    function removeCoupon(): void {
      couponCode.value = ''
      couponError.value = ''
    }

    /**
     * 切换配送方式并更新运费。
     */
    function setShippingMethod(method: ShippingMethod): void {
      shippingMethod.value = method
    }

    return {
      items,
      couponCode,
      couponError,
      coupon,
      shippingMethod,
      settings,
      totals,
      subtotal,
      totalQuantity,
      isEmpty,
      addItem,
      removeItem,
      updateQuantity,
      clear,
      applyCoupon,
      removeCoupon,
      setShippingMethod,
    }
  },
  {
    persist: {
      key: 'diysku:cart',
      pick: ['items', 'couponCode', 'shippingMethod'],
    },
  },
)
