/** 设计分享存储服务。 */
import type { Design, DesignDocument } from '@/types'

import { http } from '@/utils/http'

export interface SharedDesign {
  id: string
  title: string
  productId: string
  productSlug: string
  document: DesignDocument
  thumbnail: string
  createdAt: string
}

/**
 * 保存分享的设计记录。
 */
export function saveSharedDesign(
  design: Design,
  productSlug: string,
  title: string,
): Promise<SharedDesign> {
  return http.post<SharedDesign>('/api/shares', { design, productSlug, title })
}

/**
 * 按标识符读取分享的设计。
 */
export function getSharedDesign(id: string): Promise<SharedDesign | undefined> {
  return http.get<SharedDesign | undefined>(`/api/shares/${encodeURIComponent(id)}`)
}
