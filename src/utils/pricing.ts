/** 商品价格计算工具。 */
import type {
  CartItem,
  CartItemOption,
  Coupon,
  Product,
  ProductPackage,
  ProductVariant,
  QuantityPriceTier,
  ShopSettings,
} from '@/types'
import { Currency, ShippingMethod } from '@/types'

export const coupons: Coupon[] = [
  {
    code: 'WELCOME10',
    type: 'percentage',
    value: 10,
    description: '10% off your first order',
  },
  {
    code: 'STUDIO20',
    type: 'percentage',
    value: 20,
    minSubtotal: 15000,
    description: '20% off orders over $150',
  },
  {
    code: 'HELLO5',
    type: 'fixed',
    value: 500,
    minSubtotal: 4000,
    description: '$5 off orders over $40',
  },
]

/**
 * 生成商品的默认规格选择。
 */
export function getDefaultOptions(product: Product): Record<string, string> {
  return Object.fromEntries(
    product.options.map((option) => [option.id, option.values[0]?.id ?? '']),
  )
}

/**
 * 从规格选项中提取可用的取值。
 */
export function getOptionSelection(
  product: Product,
  selection: Record<string, string>,
): CartItemOption[] {
  return product.options.flatMap((option) => {
    const valueId = selection[option.id]
    const value = option.values.find((candidate) => candidate.id === valueId)
    if (!value) return []
    return [
      {
        optionId: option.id,
        optionName: option.name,
        valueId: value.id,
        valueLabel: value.label,
        priceDelta: value.priceDelta,
      },
    ]
  })
}

/**
 * 按规格组合查找商品变体。
 */
export function findVariant(
  product: Product,
  selection: Record<string, string>,
): ProductVariant | undefined {
  return product.variants?.find((variant) =>
    Object.entries(variant.combination).every(
      ([optionId, valueId]) => selection[optionId] === valueId,
    ),
  )
}

/**
 * 根据选项映射查找变体。
 */
export function findVariantFromOptions(
  product: Product,
  options: CartItemOption[],
): ProductVariant | undefined {
  if (!product.variants?.length) return undefined
  const selection = Object.fromEntries(options.map((option) => [option.optionId, option.valueId]))
  return findVariant(product, selection)
}

/**
 * 按数量查找对应的阶梯价格。
 */
export function findQuantityTier(
  tiers: QuantityPriceTier[] | undefined,
  quantity: number,
): QuantityPriceTier | undefined {
  return tiers
    ?.filter((tier) => quantity >= tier.minQuantity)
    .sort((a, b) => b.minQuantity - a.minQuantity)[0]
}

/**
 * 按数量查找对应的固定价套餐。
 */
export function findPackage(product: Product, quantity: number): ProductPackage | undefined {
  return product.packages?.find((item) => item.quantity === quantity)
}

/**
 * 按数量阶梯折扣调整单价。
 */
export function applyQuantityTier(unitPrice: number, tier: QuantityPriceTier | undefined): number {
  if (!tier || tier.discountPercent <= 0) return unitPrice
  return Math.max(0, Math.round(unitPrice * (1 - tier.discountPercent / 100)))
}

/**
 * 合计所选规格的附加费用。
 */
export function calculateOptionsPrice(options: CartItemOption[]): number {
  return options.reduce((total, option) => total + option.priceDelta, 0)
}

/**
 * 合计所选印刷工艺的附加费用。
 */
export function calculatePrintingPrice(product: Product, printingIds: string[] = []): number {
  return product.printings
    .filter((printing) => printingIds.includes(printing.id))
    .reduce((total, printing) => total + printing.price, 0)
}

/**
 * 按规格、数量与印刷工艺计算单价。
 */
export function calculateUnitPrice(
  product: Product,
  options: CartItemOption[],
  printingIds: string[] | string = [],
  designPrice = 0,
  quantity = 1,
): number {
  const ids = Array.isArray(printingIds) ? printingIds : printingIds ? [printingIds] : []
  const variant = findVariantFromOptions(product, options)
  const pkg = findPackage(product, quantity)
  const extras = calculatePrintingPrice(product, ids) + designPrice
  if (pkg) return Math.round(pkg.totalPrice / quantity + calculateOptionsPrice(options) + extras)
  const unitPrice = (variant?.price ?? product.basePrice + calculateOptionsPrice(options)) + extras
  return applyQuantityTier(unitPrice, findQuantityTier(product.quantityTiers, quantity))
}

/**
 * 按优惠码查找可用优惠券。
 */
export function findCoupon(code: string, subtotal: number): Coupon | undefined {
  return coupons.find(
    (coupon) =>
      coupon.code === code.trim().toUpperCase() &&
      (coupon.minSubtotal === undefined || subtotal >= coupon.minSubtotal),
  )
}

/**
 * 按优惠码计算折扣金额。
 */
export function calculateDiscount(subtotal: number, coupon?: Coupon | null): number {
  if (!coupon) return 0
  if (coupon.type === 'percentage') {
    return Math.round((subtotal * coupon.value) / 100)
  }
  return Math.min(coupon.value, subtotal)
}

export interface CartTotalsInput {
  items: CartItem[]
  settings: ShopSettings
  coupon?: Coupon | null
  shippingMethod: ShippingMethod
}

/**
 * 计算购物车的商品小计、优惠与运费。
 */
export function calculateCartTotals({ items, settings, coupon, shippingMethod }: CartTotalsInput): {
  itemCount: number
  subtotal: number
  discount: number
  shipping: number
  tax: number
  total: number
  currency: Currency
} {
  const itemCount = items.reduce((count, item) => count + item.quantity, 0)
  const subtotal = items.reduce((sum, item) => sum + item.pricing.unitPrice * item.quantity, 0)
  const discount = calculateDiscount(subtotal, coupon)
  const rate = settings.shippingRates.find((candidate) => candidate.method === shippingMethod)
  const qualifiesForFreeShipping =
    subtotal - discount >= settings.freeShippingThreshold ||
    shippingMethod === ShippingMethod.Pickup
  const shipping = items.length === 0 || qualifiesForFreeShipping ? 0 : (rate?.price ?? 0)
  const tax = Math.round((subtotal - discount) * settings.taxRate)
  const total = Math.max(0, subtotal - discount + shipping + tax)

  return {
    itemCount,
    subtotal,
    discount,
    shipping,
    tax,
    total,
    currency: settings.currency,
  }
}

/**
 * 返回配送方式的本地化名称。
 */
export function shippingLabel(method: ShippingMethod): string {
  switch (method) {
    case ShippingMethod.Express:
      return 'Express'
    case ShippingMethod.Pickup:
      return 'Studio pickup'
    default:
      return 'Standard'
  }
}
