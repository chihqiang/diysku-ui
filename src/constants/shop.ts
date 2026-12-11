/** 店铺相关的静态常量。 */
import type { SelectOption } from '@/types'

export const countries: SelectOption[] = [
  { label: 'United States', value: 'US' },
  { label: 'Canada', value: 'CA' },
  { label: 'United Kingdom', value: 'GB' },
  { label: 'Australia', value: 'AU' },
  { label: 'Austria', value: 'AT' },
  { label: 'Belgium', value: 'BE' },
  { label: 'China', value: 'CN' },
  { label: 'Denmark', value: 'DK' },
  { label: 'France', value: 'FR' },
  { label: 'Germany', value: 'DE' },
  { label: 'India', value: 'IN' },
  { label: 'Ireland', value: 'IE' },
  { label: 'Italy', value: 'IT' },
  { label: 'Japan', value: 'JP' },
  { label: 'Mexico', value: 'MX' },
  { label: 'Netherlands', value: 'NL' },
  { label: 'New Zealand', value: 'NZ' },
  { label: 'Norway', value: 'NO' },
  { label: 'Singapore', value: 'SG' },
  { label: 'South Korea', value: 'KR' },
  { label: 'Spain', value: 'ES' },
  { label: 'Sweden', value: 'SE' },
  { label: 'Switzerland', value: 'CH' },
  { label: 'Taiwan', value: 'TW' },
]

export const navLinks = [
  { labelKey: 'nav.shop', to: '/products' },
  { labelKey: 'nav.studio', to: '/studio' },
  { labelKey: 'nav.outline', to: '/outline' },
  { labelKey: 'nav.newArrivals', to: '/products?collection=new' },
]

export const paymentLabels = {
  card: 'Credit / debit card',
  paypal: 'PayPal',
  cod: 'Cash on delivery',
} as const
