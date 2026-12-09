import { describe, expect, it } from 'vitest'

import { paginate } from '@/utils/pagination'

describe('paginate', () => {
  const items = Array.from({ length: 23 }, (_, index) => index + 1)

  it('slices the requested page', () => {
    const result = paginate(items, 2, 10)
    expect(result.items).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20])
    expect(result.pageCount).toBe(3)
    expect(result.total).toBe(23)
  })

  it('clamps out-of-range pages', () => {
    expect(paginate(items, 99, 10).page).toBe(3)
    expect(paginate(items, -4, 10).page).toBe(1)
  })
})
