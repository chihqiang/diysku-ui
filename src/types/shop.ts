/** 店铺配置相关数据类型。 */
import type { Currency, Locale, ShippingMethod } from './enums'

export interface ShippingRate {
  /** 配送方式。 */
  method: ShippingMethod
  /** 配送方式展示名称。 */
  label: string
  /** 配送方式说明文案。 */
  description: string
  /** 该配送方式的费用。 */
  price: number
  /** 预计送达时间描述。 */
  estimate: string
}

export interface SocialLinks {
  /** Instagram 主页链接。 */
  instagram: string
  /** Pinterest 主页链接。 */
  pinterest: string
  /** TikTok 主页链接。 */
  tiktok: string
  /** YouTube 主页链接。 */
  youtube: string
}

export interface ShopSettings {
  /** 店铺名称。 */
  shopName: string
  /** 店铺标语。 */
  tagline: string
  /** 店铺描述。 */
  description: string
  /** 客服邮箱。 */
  supportEmail: string
  /** 客服电话。 */
  phone: string
  /** 店铺默认货币。 */
  currency: Currency
  /** 店铺默认语言。 */
  locale: Locale
  /** 免运费门槛金额。 */
  freeShippingThreshold: number
  /** 税率，用于计算订单税费。 */
  taxRate: number
  /** 各配送方式的费率配置列表。 */
  shippingRates: ShippingRate[]
  /** 店铺公告文案。 */
  announcement: string
  /** 店铺社交媒体链接。 */
  social: SocialLinks
}

export interface RevenuePoint {
  /** 数据对应的日期（ISO 日期字符串）。 */
  date: string
  /** 当日营收金额。 */
  revenue: number
  /** 当日订单数量。 */
  orders: number
}

export interface TopProduct {
  /** 关联商品 ID。 */
  productId: string
  /** 商品名称。 */
  name: string
  /** 商品图片地址。 */
  imageUrl: string
  /** 已售数量。 */
  sold: number
  /** 该商品的营收金额。 */
  revenue: number
}

export interface DashboardStats {
  /** 总营收金额。 */
  revenue: number
  /** 营收相比上一周期的变化量或变化率。 */
  revenueChange: number
  /** 总订单数。 */
  orders: number
  /** 订单数相比上一周期的变化量。 */
  ordersChange: number
  /** 总客户数。 */
  customers: number
  /** 客户数相比上一周期的变化量。 */
  customersChange: number
  /** 设计总数。 */
  designs: number
  /** 设计数相比上一周期的变化量。 */
  designsChange: number
  /** 转化率。 */
  conversionRate: number
  /** 按日期排列的营收趋势数据。 */
  revenueByDay: RevenuePoint[]
  /** 热销商品列表。 */
  topProducts: TopProduct[]
  /** 订单状态到数量的映射。 */
  statusBreakdown: Record<string, number>
}
