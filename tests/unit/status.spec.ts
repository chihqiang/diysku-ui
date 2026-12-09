import { describe, expect, it } from 'vitest'

import { OrderStatus, PaymentStatus } from '@/types'
import { orderStatusLabel, orderStatusTone, paymentStatusLabel } from '@/utils/status'

describe('order status helpers', () => {
  it('maps order status labels and tones', () => {
    expect(orderStatusLabel(OrderStatus.Processing)).toBe('In production')
    expect(orderStatusTone(OrderStatus.Delivered)).toBe('success')
    expect(orderStatusTone(OrderStatus.Cancelled)).toBe('danger')
  })

  it('maps payment labels', () => {
    expect(paymentStatusLabel(PaymentStatus.Paid)).toBe('Paid')
    expect(paymentStatusLabel(PaymentStatus.Refunded)).toBe('Refunded')
  })
})
