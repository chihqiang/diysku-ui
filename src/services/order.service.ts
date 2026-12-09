/** 订单相关的接口服务。 */
import type {
  CartItem,
  CartTotals,
  DashboardStats,
  Order,
  OrderQuery,
  PlaceOrderInput,
} from '@/types'

import { http } from '@/utils/http'

/**
 * 按筛选条件查询订单列表。
 */
export function listOrders(query: OrderQuery = {}) {
  return http.get<{
    items: Order[]
    total: number
    page: number
    pageSize: number
    pageCount: number
  }>('/api/orders', query as Record<string, unknown>)
}

/**
 * 按订单号或标识符查询订单。
 */
export function getOrder(idOrNumber: string): Promise<Order | undefined> {
  return http.get<Order | undefined>(`/api/orders/${encodeURIComponent(idOrNumber)}`)
}

/**
 * 提交订单并写入模拟数据。
 */
export function placeOrder(
  input: PlaceOrderInput,
  cartItems: CartItem[],
  totals: CartTotals,
): Promise<Order> {
  return http.post<Order>('/api/orders', { input, cartItems, totals })
}

/**
 * 更新订单状态。
 */
export function updateOrderStatus(orderId: string, status: Order['status']): Promise<Order> {
  return http.patch<Order>(`/api/orders/${encodeURIComponent(orderId)}/status`, { status })
}

/**
 * 汇总后台仪表盘所需的统计数据。
 */
export function getDashboardStats(): Promise<DashboardStats> {
  return http.get<DashboardStats>('/api/dashboard')
}
