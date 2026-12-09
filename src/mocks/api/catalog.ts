/** 模拟商品目录接口。 */
import type {
  Category,
  CategoryType,
  Clipart,
  DesignTemplate,
  FontDefinition,
  PageQuery,
  Product,
  ShopSettings,
  Testimonial,
} from '@/types'
import { Locale, ProductSort, ProductStatus } from '@/types'
import { mockDb } from '@/mocks/database'
import { localizeClipart, localizeProduct, localizeTemplate } from '@/mocks/localization'
import { clone, mockLatency } from '@/utils/async'
import { paginate } from '@/utils/pagination'

export interface ProductQuery extends PageQuery {
  featured?: boolean
  categorySlug?: string
  collection?: string
}

export interface ProductInput {
  name: string
  slug: string
  tagline: string
  description: string
  categoryId: string
  basePrice: number
  compareAtPrice?: number
  images: string[]
  featured: boolean
  status: ProductStatus
}

/**
 * 按指定规则对商品排序。
 */
function sortProducts(items: Product[], sort?: string): Product[] {
  const sorted = [...items]
  switch (sort) {
    case ProductSort.Newest:
      return sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    case ProductSort.PriceAsc:
      return sorted.sort((a, b) => a.basePrice - b.basePrice)
    case ProductSort.PriceDesc:
      return sorted.sort((a, b) => b.basePrice - a.basePrice)
    case ProductSort.BestSelling:
      return sorted.sort((a, b) => b.soldCount - a.soldCount)
    case ProductSort.Featured:
    default:
      return sorted.sort(
        (a, b) => Number(b.featured) - Number(a.featured) || b.soldCount - a.soldCount,
      )
  }
}

/**
 * 按筛选与分页条件查询商品列表。
 */
export async function listProducts(
  query: ProductQuery = {},
  locale: Locale = Locale.English,
): Promise<{
  items: Product[]
  total: number
  page: number
  pageSize: number
  pageCount: number
}> {
  await mockLatency()
  const category = query.categorySlug
    ? mockDb.categories.find((item) => item.slug === query.categorySlug)
    : undefined
  const collection = query.collection
  const status = query.status as ProductStatus | 'all' | undefined

  const filtered = mockDb.products.filter((product) => {
    if (status === 'all') {
      // 管理员可以看到所有商品。
    } else if (status) {
      if (product.status !== status) return false
    } else if (product.status !== ProductStatus.Active) {
      return false
    }
    if (query.categoryId && product.categoryId !== query.categoryId) return false
    if (category && product.categoryId !== category.id) return false
    if (query.featured !== undefined && product.featured !== query.featured) return false
    if (collection === 'new') {
      const cutoff = Date.now() - 45 * 24 * 60 * 60 * 1000
      if (new Date(product.createdAt).getTime() < cutoff) return false
    }
    return true
  })

  const search = query.search?.trim().toLowerCase() ?? ''
  const localized = filtered
    .map((product) => localizeProduct(product, locale))
    .filter((product) => {
      if (!search) return true
      return [product.name, product.tagline, ...product.tags]
        .join(' ')
        .toLowerCase()
        .includes(search)
    })

  return paginate(
    sortProducts(localized, query.sort),
    Number(query.page ?? 1),
    Number(query.pageSize ?? 9),
  )
}

/**
 * 按访问别名查询商品。
 */
export async function getProductBySlug(
  slug: string,
  locale: Locale = Locale.English,
): Promise<Product | undefined> {
  await mockLatency()
  const product = mockDb.products.find((item) => item.slug === slug)
  return product ? localizeProduct(product, locale) : undefined
}

/**
 * 按标识符查询商品。
 */
export async function getProductById(
  id: string,
  locale: Locale = Locale.English,
): Promise<Product | undefined> {
  const product = mockDb.products.find((item) => item.id === id)
  return product ? localizeProduct(product, locale) : undefined
}

/**
 * 查询与指定商品相关的推荐商品。
 */
export async function getRelatedProducts(
  product: Product,
  limit = 4,
  locale: Locale = Locale.English,
): Promise<Product[]> {
  await mockLatency()
  return mockDb.products
    .filter(
      (item) =>
        item.id !== product.id &&
        item.status === ProductStatus.Active &&
        (item.categoryId === product.categoryId || item.featured),
    )
    .slice(0, limit)
    .map((item) => localizeProduct(item, locale))
}

/**
 * 查询分类列表。
 */
export async function listCategories(type?: CategoryType): Promise<Category[]> {
  await mockLatency()
  return mockDb.categories
    .filter((category) => (type ? category.type === type : true))
    .map((category) => clone(category))
}

/**
 * 查询设计模板列表。
 */
export async function listTemplates(
  categoryId?: string,
  locale: Locale = Locale.English,
): Promise<DesignTemplate[]> {
  await mockLatency()
  return mockDb.templates
    .filter((template) => (categoryId ? template.categoryId === categoryId : true))
    .map((template) => localizeTemplate(template, locale))
}

/**
 * 查询贴纸图形列表。
 */
export async function listCliparts(
  categoryId?: string,
  locale: Locale = Locale.English,
): Promise<Clipart[]> {
  await mockLatency()
  return mockDb.cliparts
    .filter((clipart) => (categoryId ? clipart.categoryId === categoryId : true))
    .map((clipart) => localizeClipart(clipart, locale))
}

/**
 * 查询可用字体列表。
 */
export async function listFonts(): Promise<FontDefinition[]> {
  await mockLatency()
  return clone(mockDb.fonts)
}

/**
 * 查询用户评价列表。
 */
export async function listTestimonials(): Promise<Testimonial[]> {
  await mockLatency()
  return clone(mockDb.testimonials)
}

/**
 * 读取店铺配置。
 */
export async function getSettings(): Promise<ShopSettings> {
  await mockLatency()
  return clone(mockDb.settings)
}

/**
 * 修改店铺配置。
 */
export async function updateSettings(patch: Partial<ShopSettings>): Promise<ShopSettings> {
  await mockLatency()
  Object.assign(mockDb.settings, patch)
  return clone(mockDb.settings)
}

/**
 * 新建商品。
 */
export async function createProduct(
  input: ProductInput,
  locale: Locale = Locale.English,
): Promise<Product> {
  await mockLatency()
  const source = mockDb.products[0]
  if (!source) throw new Error('No template product available')
  const now = new Date().toISOString()
  const product: Product = {
    ...clone(source),
    ...input,
    id: `prod-${Date.now().toString(36)}`,
    slug: input.slug || input.name.toLowerCase().replace(/\s+/g, '-'),
    rating: 0,
    reviewCount: 0,
    soldCount: 0,
    createdAt: now,
    updatedAt: now,
  }
  mockDb.products.unshift(product)
  return localizeProduct(product, locale)
}

/**
 * 修改商品信息。
 */
export async function updateProduct(
  id: string,
  patch: Partial<Product>,
  locale: Locale = Locale.English,
): Promise<Product> {
  await mockLatency()
  const product = mockDb.products.find((item) => item.id === id)
  if (!product) throw new Error('Product not found')
  Object.assign(product, patch, { updatedAt: new Date().toISOString() })
  return localizeProduct(product, locale)
}

/**
 * 删除指定商品。
 */
export async function deleteProduct(id: string): Promise<void> {
  await mockLatency()
  const index = mockDb.products.findIndex((item) => item.id === id)
  if (index >= 0) mockDb.products.splice(index, 1)
}

/**
 * 复制商品并生成新条目。
 */
export async function duplicateProduct(
  id: string,
  locale: Locale = Locale.English,
): Promise<Product> {
  await mockLatency()
  const product = mockDb.products.find((item) => item.id === id)
  if (!product) throw new Error('Product not found')
  const copy: Product = {
    ...clone(product),
    id: `prod-${Date.now().toString(36)}`,
    name: `${product.name} (copy)`,
    slug: `${product.slug}-copy-${Date.now().toString(36).slice(-4)}`,
    status: ProductStatus.Draft,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  mockDb.products.unshift(copy)
  return localizeProduct(copy, locale)
}

/**
 * 修改设计模板。
 */
export async function updateTemplate(
  id: string,
  patch: Partial<DesignTemplate>,
): Promise<DesignTemplate> {
  await mockLatency()
  const template = mockDb.templates.find((item) => item.id === id)
  if (!template) throw new Error('Template not found')
  Object.assign(template, patch)
  return clone(template)
}

/**
 * 删除指定设计模板。
 */
export async function deleteTemplate(id: string): Promise<void> {
  await mockLatency()
  const index = mockDb.templates.findIndex((item) => item.id === id)
  if (index >= 0) mockDb.templates.splice(index, 1)
}

/**
 * 修改贴纸图形。
 */
export async function updateClipart(id: string, patch: Partial<Clipart>): Promise<Clipart> {
  await mockLatency()
  const clipart = mockDb.cliparts.find((item) => item.id === id)
  if (!clipart) throw new Error('Clipart not found')
  Object.assign(clipart, patch)
  return clone(clipart)
}

/**
 * 删除指定贴纸图形。
 */
export async function deleteClipart(id: string): Promise<void> {
  await mockLatency()
  const index = mockDb.cliparts.findIndex((item) => item.id === id)
  if (index >= 0) mockDb.cliparts.splice(index, 1)
}
