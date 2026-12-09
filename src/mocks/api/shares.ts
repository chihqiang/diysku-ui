/** 模拟设计分享接口。 */
import { createStore, get, set } from 'idb-keyval'

import type { Design, DesignDocument } from '@/types'
import { createId } from '@/utils/id'

const store = createStore('diysku-shares', 'shares')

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
export async function saveSharedDesign(
  design: Design,
  productSlug: string,
  title: string,
): Promise<SharedDesign> {
  const shared: SharedDesign = {
    id: createId('share'),
    title: title.trim() || design.name,
    productId: design.productId,
    productSlug,
    document: design.document,
    thumbnail: design.thumbnail,
    createdAt: new Date().toISOString(),
  }
  await set(shared.id, shared, store)
  return shared
}

/**
 * 按标识符读取分享的设计。
 */
export async function getSharedDesign(id: string): Promise<SharedDesign | undefined> {
  return get<SharedDesign>(id, store)
}
