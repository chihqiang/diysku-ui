/** 购物车相关数据类型。 */
import type { DesignReference } from './design'
import type { Currency, PaymentMethod, ShippingMethod } from './enums'

export interface CartItemOption {
  /** 所选商品选项的唯一标识。 */
  optionId: string
  /** 所选商品选项的名称，例如「尺码」「颜色」。 */
  optionName: string
  /** 所选选项值的唯一标识。 */
  valueId: string
  /** 所选选项值的展示文案，例如「L」「黑色」。 */
  valueLabel: string
  /** 该选项值相对基础价格的增减金额。 */
  priceDelta: number
}

export interface CartItemPricing {
  /** 商品基础单价。 */
  basePrice: number
  /** 所有已选选项产生的价格增减合计。 */
  optionsPrice: number
  /** 印刷工艺费用。 */
  printingPrice: number
  /** 设计费用。 */
  designPrice: number
  /** 最终单件价格，已包含选项、印刷与设计费用。 */
  unitPrice: number
  /** 应用数量阶梯折扣前的单件价格。 */
  beforeTierUnitPrice?: number
  /** 购买数量达到门槛后可享受的阶梯折扣列表。 */
  quantityTiers?: { minQuantity: number; discountPercent: number }[]
  /** 可选购的固定数量套装列表。 */
  packages?: { quantity: number; totalPrice: number }[]
  /** 未应用任何折扣时的常规单件价格。 */
  normalUnitPrice?: number
}

export interface CartItem {
  /** 购物车条目的唯一标识。 */
  id: string
  /** 关联商品 ID。 */
  productId: string
  /** 关联商品的 URL 标识。 */
  productSlug: string
  /** 商品名称。 */
  productName: string
  /** 商品展示图片地址。 */
  imageUrl: string
  /** 购买数量。 */
  quantity: number
  /** 结算使用的货币。 */
  currency: Currency
  /** 用户选择的商品选项列表。 */
  options: CartItemOption[]
  /** 印刷工艺名称（兼容单工艺的旧数据）。 */
  printingName?: string
  /** 印刷工艺名称列表，用于多项印刷。 */
  printingNames?: string[]
  /** 印刷工艺 ID 列表。 */
  printingIds?: string[]
  /** 关联的用户设计引用。 */
  design?: DesignReference
  /** 该商品参与设计的印刷面数量。 */
  stageCount: number
  /** 该条目的价格明细。 */
  pricing: CartItemPricing
  /** 加入购物车的时间（ISO 日期字符串）。 */
  addedAt: string
}

export interface CartTotals {
  /** 购物车中商品的总件数。 */
  itemCount: number
  /** 商品小计金额。 */
  subtotal: number
  /** 优惠折扣金额。 */
  discount: number
  /** 运费金额。 */
  shipping: number
  /** 税费金额。 */
  tax: number
  /** 应付总金额。 */
  total: number
  /** 金额使用的货币。 */
  currency: Currency
}

export interface CartSnapshot {
  /** 快照中的购物车条目列表。 */
  items: CartItem[]
  /** 快照中的金额汇总。 */
  totals: CartTotals
  /** 快照生成时间（ISO 日期字符串）。 */
  updatedAt: string
}

export type CouponType = 'percentage' | 'fixed'

export interface Coupon {
  /** 优惠码文本。 */
  code: string
  /** 优惠类型：按百分比或按固定金额。 */
  type: CouponType
  /** 优惠数值，百分比时为折扣比例，固定金额时为减免金额。 */
  value: number
  /** 可用的最低商品小计门槛。 */
  minSubtotal?: number
  /** 优惠说明文案。 */
  description: string
}

export interface CheckoutDraft {
  /** 联系邮箱。 */
  email: string
  /** 名。 */
  firstName: string
  /** 姓。 */
  lastName: string
  /** 联系电话。 */
  phone: string
  /** 收货地址第一行，通常为街道地址。 */
  line1: string
  /** 收货地址第二行，如公寓、楼层等补充信息。 */
  line2: string
  /** 所在城市。 */
  city: string
  /** 所在州/省/地区。 */
  region: string
  /** 邮政编码。 */
  postalCode: string
  /** 国家/地区代码。 */
  countryCode: string
  /** 选择的配送方式。 */
  shippingMethod: ShippingMethod
  /** 选择的支付方式。 */
  paymentMethod: PaymentMethod
  /** 订单备注。 */
  notes: string
  /** 使用的优惠码。 */
  couponCode: string
}
