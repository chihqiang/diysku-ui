/** 模拟订单接口。 */
import type {
  CartItem,
  CartTotals,
  DashboardStats,
  Order,
  OrderItem,
  OrderQuery,
  PlaceOrderInput,
  RevenuePoint,
  TopProduct,
} from '@/types'
import { OrderStatus, PaymentMethod, PaymentStatus } from '@/types'
import { mockDb } from '@/mocks/database'
import { listDesigns } from '@/mocks/api/designs'
import { clone, mockLatency } from '@/utils/async'
import { orderNumber } from '@/utils/id'
import { paginate } from '@/utils/pagination'

/**
 * 判断订单是否匹配搜索关键字。
 */
function matchesSearch(order: Order, search: string): boolean {
  const haystack = [
    order.number,
    order.customer.firstName,
    order.customer.lastName,
    order.customer.email,
  ]
    .join(' ')
    .toLowerCase()
  return haystack.includes(search)
}

/**
 * 按筛选条件查询订单列表。
 */
export async function listOrders(query: OrderQuery = {}): Promise<{
  items: Order[]
  total: number
  page: number
  pageSize: number
  pageCount: number
}> {
  await mockLatency()
  const search = query.search?.trim().toLowerCase() ?? ''
  const filtered = mockDb.orders
    .filter((order) => {
      if (query.status && order.status !== query.status) return false
      if (query.userId && order.userId !== query.userId) return false
      if (search && !matchesSearch(order, search)) return false
      return true
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  return paginate(filtered, Number(query.page ?? 1), Number(query.pageSize ?? 12))
}

/**
 * 按订单号或标识符查询订单。
 */
export async function getOrder(idOrNumber: string): Promise<Order | undefined> {
  await mockLatency()
  const order = mockDb.orders.find(
    (candidate) => candidate.id === idOrNumber || candidate.number === idOrNumber,
  )
  return order ? clone(order) : undefined
}

/**
 * 提交订单并写入模拟数据。
 */
export async function placeOrder(
  input: PlaceOrderInput,
  cartItems: CartItem[],
  totals: CartTotals,
): Promise<Order> {
  await mockLatency()

  const items: OrderItem[] = cartItems.map((item) => ({
    id: `oi-${item.id}`,
    productId: item.productId,
    productName: item.productName,
    imageUrl: item.imageUrl,
    quantity: item.quantity,
    unitPrice: item.pricing.unitPrice,
    lineTotal: item.pricing.unitPrice * item.quantity,
    options: item.options,
    printingNames: item.printingNames,
    design: item.design,
  }))

  const now = new Date()
  const sequence =
    Math.max(10247, ...mockDb.orders.map((order) => Number(order.number.replace(/\D/g, '')) || 0)) +
    1
  const order: Order = {
    id: `ord-${sequence}`,
    number: orderNumber(sequence),
    userId: input.userId,
    status: OrderStatus.Pending,
    paymentStatus:
      input.paymentMethod === PaymentMethod.CashOnDelivery
        ? PaymentStatus.Unpaid
        : PaymentStatus.Paid,
    customer: input.customer,
    shippingAddress: input.shippingAddress,
    items,
    subtotal: totals.subtotal,
    discount: totals.discount,
    shipping: totals.shipping,
    tax: totals.tax,
    total: totals.total,
    currency: totals.currency,
    paymentMethod: input.paymentMethod,
    shippingMethod: input.shippingMethod,
    notes: input.notes,
    couponCode: input.couponCode,
    timeline: [
      {
        status: OrderStatus.Pending,
        label:
          input.paymentMethod === PaymentMethod.CashOnDelivery
            ? 'Order placed — cash on delivery'
            : 'Order placed — payment captured',
        at: now.toISOString(),
      },
    ],
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  }

  mockDb.orders.unshift(order)
  return clone(order)
}

const nextEventLabel: Record<OrderStatus, string> = {
  [OrderStatus.Pending]: 'Order placed',
  [OrderStatus.Processing]: 'Moved to production',
  [OrderStatus.Shipped]: 'Parcel handed to carrier',
  [OrderStatus.Delivered]: 'Delivered',
  [OrderStatus.Cancelled]: 'Order cancelled',
}

/**
 * 更新订单状态。
 */
export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<Order> {
  await mockLatency()
  const order = mockDb.orders.find((candidate) => candidate.id === orderId)
  if (!order) throw new Error('Order not found')

  order.status = status
  order.updatedAt = new Date().toISOString()
  if (status === OrderStatus.Cancelled) {
    order.paymentStatus = PaymentStatus.Refunded
  } else if (status === OrderStatus.Pending) {
    order.paymentStatus = PaymentStatus.Unpaid
  } else {
    order.paymentStatus = PaymentStatus.Paid
  }
  order.timeline.push({
    status,
    label: nextEventLabel[status],
    at: order.updatedAt,
  })
  return clone(order)
}

/**
 * 判断时间是否落在给定区间内。
 */
function inRange(iso: string, from: number, to: number): boolean {
  const time = new Date(iso).getTime()
  return time >= from && time < to
}

/**
 * 合计订单列表的销售额。
 */
function sumRevenue(orders: Order[]): number {
  return orders.reduce((sum, order) => sum + order.total, 0)
}

/**
 * 汇总后台仪表盘所需的统计数据。
 */
export async function getDashboardStats(): Promise<DashboardStats> {
  await mockLatency()
  const now = Date.now()
  const day = 24 * 60 * 60 * 1000
  const current = mockDb.orders.filter((order) =>
    inRange(order.createdAt, now - 30 * day, now + day),
  )
  const previous = mockDb.orders.filter((order) =>
    inRange(order.createdAt, now - 60 * day, now - 30 * day),
  )
  const paidCurrent = current.filter((order) => order.status !== OrderStatus.Cancelled)
  const paidPrevious = previous.filter((order) => order.status !== OrderStatus.Cancelled)

  const revenue = sumRevenue(paidCurrent)
  const previousRevenue = sumRevenue(paidPrevious)
  const revenueChange =
    previousRevenue === 0 ? 100 : ((revenue - previousRevenue) / previousRevenue) * 100

  const uniqueCustomers = new Set(paidCurrent.map((order) => order.customer.email)).size
  const previousCustomers = new Set(paidPrevious.map((order) => order.customer.email)).size
  const customersChange =
    previousCustomers === 0
      ? 100
      : ((uniqueCustomers - previousCustomers) / previousCustomers) * 100

  const designs = await listDesigns().catch(() => [])

  const revenueByDay: RevenuePoint[] = Array.from({ length: 14 }, (_, index) => {
    const date = new Date(now - (13 - index) * day)
    date.setHours(0, 0, 0, 0)
    const start = date.getTime()
    const end = start + day
    const dayOrders = mockDb.orders.filter(
      (order) => order.status !== OrderStatus.Cancelled && inRange(order.createdAt, start, end),
    )
    return {
      date: date.toISOString(),
      revenue: sumRevenue(dayOrders),
      orders: dayOrders.length,
    }
  })

  const productTotals = new Map<string, TopProduct>()
  for (const order of paidCurrent) {
    for (const item of order.items) {
      const existing = productTotals.get(item.productId)
      if (existing) {
        existing.sold += item.quantity
        existing.revenue += item.lineTotal
      } else {
        productTotals.set(item.productId, {
          productId: item.productId,
          name: item.productName,
          imageUrl: item.imageUrl,
          sold: item.quantity,
          revenue: item.lineTotal,
        })
      }
    }
  }

  const statusBreakdown: Record<string, number> = {}
  for (const order of mockDb.orders) {
    statusBreakdown[order.status] = (statusBreakdown[order.status] ?? 0) + 1
  }

  return {
    revenue,
    revenueChange: Number(revenueChange.toFixed(1)),
    orders: current.length,
    ordersChange:
      previous.length === 0
        ? 100
        : Number((((current.length - previous.length) / previous.length) * 100).toFixed(1)),
    customers: uniqueCustomers,
    customersChange: Number(customersChange.toFixed(1)),
    designs: designs.length,
    designsChange: 12.5,
    conversionRate: Number(Math.min(9.8, 2.4 + current.length / 10).toFixed(1)),
    revenueByDay,
    topProducts: [...productTotals.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5),
    statusBreakdown,
  }
}
