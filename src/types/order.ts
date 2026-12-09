/** 订单相关数据类型。 */
import type { Address, CustomerInfo } from './common'
import type { CartItem } from './cart'
import type { DesignReference } from './design'
import type { Currency, OrderStatus, PaymentMethod, PaymentStatus, ShippingMethod } from './enums'

export interface OrderItem {
  /** 订单明细唯一标识。 */
  id: string
  /** 关联商品 ID。 */
  productId: string
  /** 下单时的商品名称快照。 */
  productName: string
  /** 下单时的商品图片地址快照。 */
  imageUrl: string
  /** 购买数量。 */
  quantity: number
  /** 单件成交价格。 */
  unitPrice: number
  /** 该明细的小计金额。 */
  lineTotal: number
  /** 所选商品选项列表。 */
  options: CartItem['options']
  /** 所选印刷工艺名称列表。 */
  printingNames?: string[]
  /** 关联的用户设计引用。 */
  design?: DesignReference
}

export interface OrderTimelineEvent {
  /** 该时间节点对应的订单状态。 */
  status: OrderStatus
  /** 状态展示文案。 */
  label: string
  /** 状态发生时间（ISO 日期字符串）。 */
  at: string
}

export interface Order {
  /** 订单唯一标识。 */
  id: string
  /** 订单编号，用于展示与查询。 */
  number: string
  /** 下单用户 ID，游客下单时为空。 */
  userId?: string
  /** 订单当前状态。 */
  status: OrderStatus
  /** 订单支付状态。 */
  paymentStatus: PaymentStatus
  /** 下单客户信息。 */
  customer: CustomerInfo
  /** 收货地址。 */
  shippingAddress: Address
  /** 账单地址，未提供时与收货地址一致。 */
  billingAddress?: Address
  /** 订单明细列表。 */
  items: OrderItem[]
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
  /** 订单金额使用的货币。 */
  currency: Currency
  /** 支付方式。 */
  paymentMethod: PaymentMethod
  /** 配送方式。 */
  shippingMethod: ShippingMethod
  /** 订单备注。 */
  notes?: string
  /** 使用的优惠码。 */
  couponCode?: string
  /** 订单状态时间线。 */
  timeline: OrderTimelineEvent[]
  /** 订单创建时间（ISO 日期字符串）。 */
  createdAt: string
  /** 订单最后更新时间（ISO 日期字符串）。 */
  updatedAt: string
}

export interface PlaceOrderInput {
  /** 下单用户 ID，游客下单时为空。 */
  userId?: string
  /** 客户信息。 */
  customer: CustomerInfo
  /** 收货地址。 */
  shippingAddress: Address
  /** 支付方式。 */
  paymentMethod: PaymentMethod
  /** 配送方式。 */
  shippingMethod: ShippingMethod
  /** 订单备注。 */
  notes?: string
  /** 使用的优惠码。 */
  couponCode?: string
}

export interface OrderQuery {
  /** 页码，从 1 开始。 */
  page?: number
  /** 每页显示的记录数。 */
  pageSize?: number
  /** 按订单状态筛选。 */
  status?: OrderStatus
  /** 搜索关键词，通常匹配订单编号或客户信息。 */
  search?: string
  /** 按用户 ID 筛选。 */
  userId?: string
}
