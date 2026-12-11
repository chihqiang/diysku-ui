/** 提供枚举值本地化标签的组合式函数。 */
import { useI18n } from 'vue-i18n'

import type { Category, PaymentMethod, ProductAvailability, ProductStage } from '@/types'
import {
  DesignStatus,
  OutlineDifficulty,
  OutlineRequestStatus,
  OrderStatus,
  PaymentMethod as PaymentMethodEnum,
  PaymentStatus,
  ProductAvailability as AvailabilityEnum,
  ProductStatus,
  ShippingMethod,
} from '@/types'

const optionNameKeys: Record<string, string> = {
  Size: 'size',
  Fit: 'fit',
  Colour: 'colour',
  Color: 'colour',
  Device: 'model',
  Finish: 'finish',
  'Pack size': 'pack',
  Age: 'age',
}

const timelineKeys: Record<string, string> = {
  'Order placed': 'orderPlaced',
  'Payment confirmed': 'paymentConfirmed',
  'In production': 'inProduction',
  Shipped: 'shipped',
  Delivered: 'delivered',
  'Cancelled & refunded': 'cancelledRefunded',
  'Moved to production': 'movedToProduction',
  'Parcel handed to carrier': 'handedToCarrier',
  'Order cancelled': 'orderCancelled',
  'Order placed — cash on delivery': 'placedCod',
  'Order placed — payment captured': 'placedCaptured',
}

const availabilityKeys: Record<ProductAvailability, string> = {
  [AvailabilityEnum.InStock]: 'inStock',
  [AvailabilityEnum.MadeToOrder]: 'madeToOrder',
  [AvailabilityEnum.SoldOut]: 'soldOut',
}

export interface Labels {
  orderStatus: (status: OrderStatus) => string
  paymentStatus: (status: PaymentStatus) => string
  productStatus: (status: ProductStatus) => string
  availability: (status: ProductAvailability) => string
  designStatus: (status: DesignStatus) => string
  outlineStatus: (status: OutlineRequestStatus) => string
  outlineDifficulty: (difficulty: OutlineDifficulty) => string
  optionName: (name: string) => string
  categoryName: (category: Category) => string
  categoryDescription: (category: Category) => string
  stageName: (stage: ProductStage) => string
  paymentMethod: (method: PaymentMethod) => string
  shippingMethod: (method: ShippingMethod) => string
  shippingDescription: (method: ShippingMethod) => string
  shippingEstimate: (method: ShippingMethod) => string
  timelineLabel: (label: string) => string
}

/**
 * 提供常用枚举值的本地化标签。
 */
export function useLabels(): Labels {
  const { t, te } = useI18n()

  /**
   * 返回规格名称的本地化文本。
   */
  function optionName(name: string): string {
    const key = optionNameKeys[name]
    if (key && te(`catalog.optionNames.${key}`)) return t(`catalog.optionNames.${key}`)
    return name
  }

  return {
    orderStatus: (status) => t(`status.order.${status}`),
    paymentStatus: (status) => t(`status.payment.${status}`),
    productStatus: (status) => t(`status.product.${status}`),
    availability: (status) => t(`status.availability.${availabilityKeys[status] ?? 'inStock'}`),
    designStatus: (status) => t(`status.design.${status}`),
    outlineStatus: (status) => t(`status.outline.${status}`),
    outlineDifficulty: (difficulty) => t(`status.outlineDifficulty.${difficulty}`),
    optionName,
    categoryName: (category) => {
      const key = `catalog.categories.${category.slug}`
      return te(key) ? t(key) : category.name
    },
    categoryDescription: (category) => {
      const key = `catalog.categoryDescriptions.${category.slug}`
      return te(key) ? t(key) : category.description
    },
    stageName: (stage) => {
      if (
        stage.side === 'front' ||
        stage.side === 'back' ||
        stage.side === 'left' ||
        stage.side === 'right'
      ) {
        return t(`catalog.stages.${stage.side}`)
      }
      return stage.name
    },
    paymentMethod: (method) =>
      method === PaymentMethodEnum.PayPal
        ? t('payment.paypalShort')
        : method === PaymentMethodEnum.CashOnDelivery
          ? t('payment.cod')
          : t('payment.cardShort'),
    shippingMethod: (method) => t(`shipping.${method}`),
    shippingDescription: (method) => t(`shipping.${method}Desc`),
    shippingEstimate: (method) => t(`shipping.${method}Estimate`),
    timelineLabel: (label) => {
      const key = timelineKeys[label]
      return key ? t(`timeline.${key}`) : label
    },
  }
}
