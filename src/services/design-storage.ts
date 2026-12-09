/** 设计存储服务。 */
import type { Design } from '@/types'

import { http } from '@/utils/http'

/**
 * 保存设计到本地存储。
 */
export function saveDesign(design: Design): Promise<Design> {
  return http.post<Design>('/api/designs', design)
}

/**
 * 按标识符读取设计。
 */
export function getDesign(id: string): Promise<Design | undefined> {
  return http.get<Design | undefined>(`/api/designs/${encodeURIComponent(id)}`)
}

/**
 * 删除指定设计。
 */
export function deleteDesign(id: string): Promise<void> {
  return http.delete<void>(`/api/designs/${encodeURIComponent(id)}`)
}

/**
 * 查询已保存的设计列表。
 */
export function listDesigns(): Promise<Design[]> {
  return http.get<Design[]>('/api/designs')
}
