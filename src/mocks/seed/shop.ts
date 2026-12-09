/** 店铺运营数据的初始种子。 */
import {
  Currency,
  Locale,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ShippingMethod,
  UserRole,
} from '@/types'
import type { Address, Order, OrderItem, ShopSettings, User } from '@/types'
import {
  DEMO_ADMIN_EMAIL,
  DEMO_ADMIN_PASSWORD,
  DEMO_CUSTOMER_EMAIL,
  DEMO_CUSTOMER_PASSWORD,
  SUPPORT_EMAIL,
} from '@/constants/app'
import { products } from './products'

export interface MockUser extends User {
  password: string
}

export const users: MockUser[] = [
  {
    id: 'usr-demo',
    name: 'Alex Morgan',
    email: DEMO_CUSTOMER_EMAIL,
    password: DEMO_CUSTOMER_PASSWORD,
    role: UserRole.Customer,
    phone: '+1 (415) 555-0142',
    avatarUrl: '',
    defaultAddress: {
      firstName: 'Alex',
      lastName: 'Morgan',
      line1: '2148 Fillmore Street',
      line2: 'Apt 3B',
      city: 'San Francisco',
      region: 'CA',
      postalCode: '94115',
      countryCode: 'US',
    },
    createdAt: '2026-03-14T10:00:00.000Z',
  },
  {
    id: 'usr-admin',
    name: 'Riley Park',
    email: DEMO_ADMIN_EMAIL,
    password: DEMO_ADMIN_PASSWORD,
    role: UserRole.Admin,
    phone: '+1 (212) 555-0198',
    avatarUrl: '',
    createdAt: '2025-11-01T10:00:00.000Z',
  },
  {
    id: 'usr-maya',
    name: 'Maya Chen',
    email: 'maya@example.com',
    password: 'maya1234',
    role: UserRole.Customer,
    phone: '+86 138 0000 1234',
    createdAt: '2026-05-22T10:00:00.000Z',
  },
  {
    id: 'usr-jonas',
    name: 'Jonas Berg',
    email: 'jonas@example.com',
    password: 'jonas1234',
    role: UserRole.Customer,
    phone: '+45 20 30 40 50',
    createdAt: '2026-06-10T10:00:00.000Z',
  },
]

export const shopSettings: ShopSettings = {
  shopName: 'DIYSKU Studio',
  tagline: 'Make it yours.',
  description:
    'A print-on-demand studio for people with something to say. Design it, we print it, you wear it.',
  supportEmail: SUPPORT_EMAIL,
  phone: '+1 (415) 555-0100',
  currency: Currency.USD,
  locale: Locale.English,
  freeShippingThreshold: 12000,
  taxRate: 0.08,
  shippingRates: [
    {
      method: ShippingMethod.Standard,
      label: 'Standard',
      description: 'Tracked, carbon-neutral delivery.',
      price: 695,
      estimate: '4–7 business days',
    },
    {
      method: ShippingMethod.Express,
      label: 'Express',
      description: 'Priority production and express shipping.',
      price: 1495,
      estimate: '2–3 business days',
    },
    {
      method: ShippingMethod.Pickup,
      label: 'Studio pickup',
      description: 'Collect from our San Francisco studio.',
      price: 0,
      estimate: 'Ready in 3 days',
    },
  ],
  announcement: 'Free standard shipping over $120 · Every piece printed on demand',
  social: {
    instagram: 'https://instagram.com',
    pinterest: 'https://pinterest.com',
    tiktok: 'https://tiktok.com',
    youtube: 'https://youtube.com',
  },
}

const profiles = [
  {
    customer: {
      firstName: 'Alex',
      lastName: 'Morgan',
      email: DEMO_CUSTOMER_EMAIL,
      phone: '+1 (415) 555-0142',
    },
    address: {
      firstName: 'Alex',
      lastName: 'Morgan',
      line1: '2148 Fillmore Street',
      line2: 'Apt 3B',
      city: 'San Francisco',
      region: 'CA',
      postalCode: '94115',
      countryCode: 'US',
    } satisfies Address,
    userId: 'usr-demo',
  },
  {
    customer: {
      firstName: 'Maya',
      lastName: 'Chen',
      email: 'maya@example.com',
      phone: '+86 138 0000 1234',
    },
    address: {
      firstName: 'Maya',
      lastName: 'Chen',
      line1: '88 Wukang Road',
      line2: 'Xuhui District',
      city: 'Shanghai',
      region: 'SH',
      postalCode: '200031',
      countryCode: 'CN',
    } satisfies Address,
    userId: 'usr-maya',
  },
  {
    customer: {
      firstName: 'Jonas',
      lastName: 'Berg',
      email: 'jonas@example.com',
      phone: '+45 20 30 40 50',
    },
    address: {
      firstName: 'Jonas',
      lastName: 'Berg',
      line1: 'Nørrebrogade 42',
      city: 'Copenhagen',
      region: '',
      postalCode: '2200',
      countryCode: 'DK',
    } satisfies Address,
    userId: 'usr-jonas',
  },
  {
    customer: {
      firstName: 'Priya',
      lastName: 'Nair',
      email: 'priya@example.com',
      phone: '+91 98450 12345',
    },
    address: {
      firstName: 'Priya',
      lastName: 'Nair',
      line1: '12 Lavelle Road',
      city: 'Bengaluru',
      region: 'KA',
      postalCode: '560001',
      countryCode: 'IN',
    } satisfies Address,
    userId: undefined,
  },
  {
    customer: {
      firstName: 'Luis',
      lastName: 'Ortega',
      email: 'luis@example.com',
      phone: '+52 55 1234 5678',
    },
    address: {
      firstName: 'Luis',
      lastName: 'Ortega',
      line1: 'Av. Álvaro Obregón 99',
      city: 'Mexico City',
      region: 'CDMX',
      postalCode: '06700',
      countryCode: 'MX',
    } satisfies Address,
    userId: undefined,
  },
] as const

/**
 * 按订单创建时间推断演示状态。
 */
const statusForAge = (age: number): OrderStatus => {
  if (age <= 1) return OrderStatus.Pending
  if (age <= 3) return OrderStatus.Processing
  if (age <= 7) return OrderStatus.Shipped
  if (age <= 40) return OrderStatus.Delivered
  return OrderStatus.Delivered
}

/**
 * 按订单状态生成进度时间线。
 */
const timelineFor = (status: OrderStatus, createdAt: Date): Order['timeline'] => {
  /** 按给定天数偏移计算时间戳。 */
  const at = (offset: number) =>
    new Date(createdAt.getTime() + offset * 24 * 60 * 60 * 1000).toISOString()
  const placed = { status: OrderStatus.Pending, label: 'Order placed', at: createdAt.toISOString() }
  switch (status) {
    case OrderStatus.Processing:
      return [
        placed,
        { status: OrderStatus.Processing, label: 'Payment confirmed', at: at(1) },
        { status: OrderStatus.Processing, label: 'In production', at: at(1.5) },
      ]
    case OrderStatus.Shipped:
      return [
        placed,
        { status: OrderStatus.Processing, label: 'Payment confirmed', at: at(1) },
        { status: OrderStatus.Processing, label: 'In production', at: at(1.5) },
        { status: OrderStatus.Shipped, label: 'Shipped', at: at(3) },
      ]
    case OrderStatus.Delivered:
      return [
        placed,
        { status: OrderStatus.Processing, label: 'Payment confirmed', at: at(1) },
        { status: OrderStatus.Processing, label: 'In production', at: at(1.5) },
        { status: OrderStatus.Shipped, label: 'Shipped', at: at(3) },
        { status: OrderStatus.Delivered, label: 'Delivered', at: at(6) },
      ]
    case OrderStatus.Cancelled:
      return [placed, { status: OrderStatus.Cancelled, label: 'Cancelled & refunded', at: at(1) }]
    default:
      return [placed]
  }
}

/**
 * 生成用于演示的订单数据。
 */
const buildOrders = (): Order[] => {
  const now = new Date()
  const orders: Order[] = []

  for (let index = 0; index < 22; index += 1) {
    const age = index === 0 ? 0 : Math.round(index * 2.1)
    const profile = profiles[index % profiles.length]
    if (!profile) continue
    const createdAt = new Date(now.getTime() - age * 24 * 60 * 60 * 1000)
    createdAt.setHours(9 + (index % 9), (index * 7) % 60, 0, 0)

    const itemCount = index % 4 === 0 ? 2 : 1
    const items: OrderItem[] = []
    for (let itemIndex = 0; itemIndex < itemCount; itemIndex += 1) {
      const product = products[(index * 3 + itemIndex * 5) % products.length]
      if (!product) continue
      const quantity = 1 + ((index + itemIndex) % 2)
      const unitPrice = product.basePrice + (index % 3) * 200
      items.push({
        id: `oi-${index}-${itemIndex}`,
        productId: product.id,
        productName: product.name,
        imageUrl: product.images[0] ?? '',
        quantity,
        unitPrice,
        lineTotal: unitPrice * quantity,
        options: [
          {
            optionId: 'size',
            optionName: 'Size',
            valueId: 'm',
            valueLabel: 'M',
            priceDelta: 0,
          },
        ],
      })
    }

    const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0)
    const shippingMethod = index % 7 === 0 ? ShippingMethod.Express : ShippingMethod.Standard
    const shipping = subtotal >= 12000 ? 0 : shippingMethod === ShippingMethod.Express ? 1495 : 695
    const tax = Math.round(subtotal * 0.08)
    const status = index % 11 === 0 ? OrderStatus.Cancelled : statusForAge(age)
    const paymentMethod = index % 3 === 0 ? PaymentMethod.PayPal : PaymentMethod.Card

    orders.push({
      id: `ord-${10248 + index}`,
      number: `DSK-${10248 + index}`,
      userId: profile.userId,
      status,
      paymentStatus:
        status === OrderStatus.Cancelled
          ? PaymentStatus.Refunded
          : status === OrderStatus.Pending
            ? PaymentStatus.Unpaid
            : PaymentStatus.Paid,
      customer: { ...profile.customer },
      shippingAddress: { ...profile.address },
      items,
      subtotal,
      discount: 0,
      shipping,
      tax,
      total: subtotal + shipping + tax,
      currency: Currency.USD,
      paymentMethod,
      shippingMethod,
      timeline: timelineFor(status, createdAt),
      createdAt: createdAt.toISOString(),
      updatedAt: new Date(createdAt.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    })
  }

  return orders
}

export const orders: Order[] = buildOrders()
