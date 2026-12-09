/** 通用数据类型。 */
import type { Currency } from './enums'

/** 以货币最小单位表示的金额（美元/欧元为分）。 */
export interface Money {
  /** 金额数值，以货币最小单位表示。 */
  amount: number
  /** 金额对应的货币。 */
  currency: Currency
}

export interface Paginated<T> {
  /** 当前页的数据项列表。 */
  items: T[]
  /** 满足查询条件的总记录数。 */
  total: number
  /** 当前页码，从 1 开始。 */
  page: number
  /** 每页显示的记录数。 */
  pageSize: number
  /** 总页数。 */
  pageCount: number
}

export interface PageQuery {
  /** 页码，从 1 开始。 */
  page?: number
  /** 每页显示的记录数。 */
  pageSize?: number
  /** 搜索关键词。 */
  search?: string
  /** 按分类 ID 筛选。 */
  categoryId?: string
  /** 排序字段或排序方式。 */
  sort?: string
  /** 按状态筛选。 */
  status?: string
}

export interface SelectOption<T extends string = string> {
  /** 选项展示文案。 */
  label: string
  /** 选项对应的值。 */
  value: T
  /** 是否禁用该选项。 */
  disabled?: boolean
}

export interface ImageAsset {
  /** 图片资源地址。 */
  src: string
  /** 图片的替代文本，用于无障碍访问。 */
  alt: string
  /** 图片宽度（像素）。 */
  width?: number
  /** 图片高度（像素）。 */
  height?: number
}

export interface CustomerInfo {
  /** 客户名。 */
  firstName: string
  /** 客户姓。 */
  lastName: string
  /** 客户邮箱。 */
  email: string
  /** 客户联系电话。 */
  phone: string
}

export interface Address {
  /** 收件人名。 */
  firstName: string
  /** 收件人姓。 */
  lastName: string
  /** 地址第一行，通常为街道地址。 */
  line1: string
  /** 地址第二行，如公寓、楼层等补充信息。 */
  line2?: string
  /** 所在城市。 */
  city: string
  /** 所在州/省/地区。 */
  region?: string
  /** 邮政编码。 */
  postalCode: string
  /** 国家/地区代码。 */
  countryCode: string
}

export interface DateRange {
  /** 范围起始日期（ISO 日期字符串）。 */
  from: string
  /** 范围结束日期（ISO 日期字符串）。 */
  to: string
}
