/** 模拟数据库与初始数据管理。 */
import { reactive, watch } from 'vue'

import type {
  Category,
  Clipart,
  DesignTemplate,
  FontDefinition,
  Order,
  Product,
  ShopSettings,
  Testimonial,
} from '@/types'
import { categories, products } from './seed/products'
import { clipartCategories, cliparts, designTemplates, fonts, testimonials } from './seed/catalog'
import { orders, shopSettings, users, type MockUser } from './seed/shop'

export interface MockDatabase {
  schemaVersion: number
  products: Product[]
  categories: Category[]
  templates: DesignTemplate[]
  cliparts: Clipart[]
  fonts: FontDefinition[]
  testimonials: Testimonial[]
  orders: Order[]
  users: MockUser[]
  settings: ShopSettings
}

const SCHEMA_VERSION = 1
const STORAGE_KEY = 'diysku:mock-db'

/**
 * 生成初始演示数据。
 */
export function createSeedDatabase(): MockDatabase {
  return structuredClone({
    schemaVersion: SCHEMA_VERSION,
    products,
    categories: [...categories, ...clipartCategories],
    templates: designTemplates,
    cliparts,
    fonts,
    testimonials,
    orders,
    users,
    settings: shopSettings,
  })
}

/**
 * 从本地存储读取模拟数据库。
 */
function loadDatabase(): MockDatabase {
  const seed = createSeedDatabase()
  if (typeof window === 'undefined') return seed

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return seed
    const parsed = JSON.parse(raw) as Partial<MockDatabase>
    if (parsed.schemaVersion !== SCHEMA_VERSION) return seed
    return {
      ...seed,
      ...parsed,
      schemaVersion: SCHEMA_VERSION,
    }
  } catch {
    return seed
  }
}

export const mockDb = reactive<MockDatabase>(loadDatabase())

if (typeof window !== 'undefined') {
  watch(
    mockDb,
    (value) => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
      } catch (error) {
        console.warn('[mock-db] Unable to persist the local database', error)
      }
    },
    { deep: true },
  )
}

/** Restore the seeded catalogue. Used by the admin settings screen and tests. */
export function resetMockDatabase(): void {
  const seed = createSeedDatabase()
  const record = mockDb as unknown as Record<string, unknown>
  for (const key of Object.keys(record)) {
    delete record[key]
  }
  Object.assign(mockDb, seed)
}
