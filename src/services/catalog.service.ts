/** 商品目录相关的接口服务。 */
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

import { http } from '@/utils/http'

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
  status: import('@/types').ProductStatus
}

/**
 * 按筛选与分页条件查询商品列表。
 */
export function listProducts(query: ProductQuery = {}) {
  return http.get<{
    items: Product[]
    total: number
    page: number
    pageSize: number
    pageCount: number
  }>('/api/products', query as Record<string, unknown>)
}

/**
 * 按访问别名查询商品。
 */
export function getProductBySlug(slug: string): Promise<Product | undefined> {
  return http.get<Product | undefined>(`/api/products/slug/${encodeURIComponent(slug)}`)
}

/**
 * 按标识符查询商品。
 */
export function getProductById(id: string): Promise<Product | undefined> {
  return http.get<Product | undefined>(`/api/products/${encodeURIComponent(id)}`)
}

/**
 * 查询与指定商品相关的推荐商品。
 */
export function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  return http.get<Product[]>(`/api/products/${encodeURIComponent(product.id)}/related`, { limit })
}

/**
 * 查询分类列表。
 */
export function listCategories(type?: CategoryType): Promise<Category[]> {
  return http.get<Category[]>('/api/categories', { type })
}

/**
 * 查询设计模板列表。
 */
export function listTemplates(categoryId?: string): Promise<DesignTemplate[]> {
  return http.get<DesignTemplate[]>('/api/templates', { categoryId })
}

/**
 * 查询贴纸图形列表。
 */
export function listCliparts(categoryId?: string): Promise<Clipart[]> {
  return http.get<Clipart[]>('/api/cliparts', { categoryId })
}

/**
 * 查询可用字体列表。
 */
export function listFonts(): Promise<FontDefinition[]> {
  return http.get<FontDefinition[]>('/api/fonts')
}

/**
 * 查询用户评价列表。
 */
export function listTestimonials(): Promise<Testimonial[]> {
  return http.get<Testimonial[]>('/api/testimonials')
}

/**
 * 读取店铺配置。
 */
export function getSettings(): Promise<ShopSettings> {
  return http.get<ShopSettings>('/api/settings')
}

/**
 * 修改店铺配置。
 */
export function updateSettings(patch: Partial<ShopSettings>): Promise<ShopSettings> {
  return http.put<ShopSettings>('/api/settings', patch)
}

/**
 * 新建商品。
 */
export function createProduct(input: ProductInput): Promise<Product> {
  return http.post<Product>('/api/products', input)
}

/**
 * 修改商品信息。
 */
export function updateProduct(id: string, patch: Partial<Product>): Promise<Product> {
  return http.put<Product>(`/api/products/${encodeURIComponent(id)}`, patch)
}

/**
 * 删除指定商品。
 */
export function deleteProduct(id: string): Promise<void> {
  return http.delete<void>(`/api/products/${encodeURIComponent(id)}`)
}

/**
 * 复制商品并生成新条目。
 */
export function duplicateProduct(id: string): Promise<Product> {
  return http.post<Product>(`/api/products/${encodeURIComponent(id)}/duplicate`)
}

/**
 * 修改设计模板。
 */
export function updateTemplate(
  id: string,
  patch: Partial<DesignTemplate>,
): Promise<DesignTemplate> {
  return http.put<DesignTemplate>(`/api/templates/${encodeURIComponent(id)}`, patch)
}

/**
 * 删除指定设计模板。
 */
export function deleteTemplate(id: string): Promise<void> {
  return http.delete<void>(`/api/templates/${encodeURIComponent(id)}`)
}

/**
 * 修改贴纸图形。
 */
export function updateClipart(id: string, patch: Partial<Clipart>): Promise<Clipart> {
  return http.put<Clipart>(`/api/cliparts/${encodeURIComponent(id)}`, patch)
}

/**
 * 删除指定贴纸图形。
 */
export function deleteClipart(id: string): Promise<void> {
  return http.delete<void>(`/api/cliparts/${encodeURIComponent(id)}`)
}

/**
 * 重置演示数据。
 */
export function resetDemoData(): Promise<void> {
  return http.post<void>('/api/admin/reset')
}
