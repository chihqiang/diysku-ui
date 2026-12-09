/** 分页计算工具。 */
import type { Paginated } from '@/types'

export function paginate<T>(items: T[], page = 1, pageSize = 12): Paginated<T> {
  const safePageSize = Math.max(1, pageSize)
  const pageCount = Math.max(1, Math.ceil(items.length / safePageSize))
  const safePage = Math.min(Math.max(1, page), pageCount)
  const start = (safePage - 1) * safePageSize
  return {
    items: items.slice(start, start + safePageSize),
    total: items.length,
    page: safePage,
    pageSize: safePageSize,
    pageCount,
  }
}
