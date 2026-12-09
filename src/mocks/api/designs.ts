/** 模拟设计存储接口。 */
import { createStore, del, get, keys, set } from 'idb-keyval'

import type { Design } from '@/types'

const store = createStore('diysku-studio', 'designs')

/**
 * 保存设计到本地存储。
 */
export async function saveDesign(design: Design): Promise<Design> {
  await set(design.id, design, store)
  return design
}

/**
 * 按标识符读取设计。
 */
export async function getDesign(id: string): Promise<Design | undefined> {
  return get<Design>(id, store)
}

/**
 * 删除指定设计。
 */
export async function deleteDesign(id: string): Promise<void> {
  await del(id, store)
}

/**
 * 查询已保存的设计列表。
 */
export async function listDesigns(): Promise<Design[]> {
  const allKeys = await keys(store)
  const records = await Promise.all(allKeys.map((key) => get<Design>(key, store)))
  return records
    .filter((record): record is Design => Boolean(record))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}
