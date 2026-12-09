/** 状态显示工具。 */
import { OrderStatus, PaymentStatus, UserRole } from '@/types'

export type StatusTone =
  'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'lime' | 'outline' | 'dark'

/**
 * 返回订单状态的本地化名称。
 */
export function orderStatusLabel(status: OrderStatus): string {
  switch (status) {
    case OrderStatus.Pending:
      return 'Pending'
    case OrderStatus.Processing:
      return 'In production'
    case OrderStatus.Shipped:
      return 'Shipped'
    case OrderStatus.Delivered:
      return 'Delivered'
    case OrderStatus.Cancelled:
      return 'Cancelled'
    default:
      return status
  }
}

/**
 * 返回订单状态对应的显示色调。
 */
export function orderStatusTone(status: OrderStatus): StatusTone {
  switch (status) {
    case OrderStatus.Pending:
      return 'warning'
    case OrderStatus.Processing:
      return 'brand'
    case OrderStatus.Shipped:
      return 'lime'
    case OrderStatus.Delivered:
      return 'success'
    case OrderStatus.Cancelled:
      return 'danger'
    default:
      return 'neutral'
  }
}

/**
 * 返回支付状态的本地化名称。
 */
export function paymentStatusLabel(status: PaymentStatus): string {
  switch (status) {
    case PaymentStatus.Paid:
      return 'Paid'
    case PaymentStatus.Refunded:
      return 'Refunded'
    default:
      return 'Unpaid'
  }
}

/**
 * 返回用户角色的本地化名称。
 */
export function roleLabel(role: UserRole): string {
  return role === UserRole.Admin ? 'Admin' : 'Customer'
}
