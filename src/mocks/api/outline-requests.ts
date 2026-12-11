/** 图片轮廓询价 Mock API。 */
import { createStore, get, keys, set } from 'idb-keyval'

import {
  Currency,
  OutlineRequestStatus,
  type CreateOutlineRequestInput,
  type OutlineQuoteInput,
  type OutlineRequest,
  type OutlineRequestFiles,
  type OutlineRequestQuery,
} from '@/types'
import { mockLatency } from '@/utils/async'
import { createId } from '@/utils/id'

const requestStore = createStore('diysku-outline-requests', 'requests')
const fileStore = createStore('diysku-outline-files', 'files')

async function allRequests(): Promise<OutlineRequest[]> {
  const records = await Promise.all(
    (await keys(requestStore)).map((key) => get<OutlineRequest>(key, requestStore)),
  )
  return records
    .filter((record): record is OutlineRequest => Boolean(record))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/**
 * 提交轮廓询价。
 */
export async function createOutlineRequest(
  input: CreateOutlineRequestInput,
): Promise<OutlineRequest> {
  await mockLatency()
  const now = new Date().toISOString()
  const count = (await keys(requestStore)).length + 1
  const request: OutlineRequest = {
    id: createId('outreq'),
    number: `OUT-${String(count).padStart(5, '0')}`,
    userId: input.userId,
    contactName: input.contactName,
    contactEmail: input.contactEmail,
    notes: input.notes,
    sourceName: input.sourceName,
    previewUrl: input.previewUrl,
    width: input.width,
    height: input.height,
    parameters: input.parameters,
    currency: Currency.USD,
    status: OutlineRequestStatus.Submitted,
    createdAt: now,
    updatedAt: now,
  }
  await set(request.id, request, requestStore)
  await set(request.id, input.files, fileStore)
  return request
}

/**
 * 查询询价列表。
 */
export async function listOutlineRequests(
  query: OutlineRequestQuery = {},
): Promise<OutlineRequest[]> {
  await mockLatency()
  const search = query.search?.trim().toLowerCase() ?? ''
  return (await allRequests()).filter((request) => {
    if (query.userId && request.userId !== query.userId) return false
    if (query.status && query.status !== 'all' && request.status !== query.status) return false
    if (search) {
      const haystack =
        `${request.number} ${request.contactName} ${request.contactEmail}`.toLowerCase()
      if (!haystack.includes(search)) return false
    }
    return true
  })
}

/**
 * 按标识符读取询价。
 */
export async function getOutlineRequest(id: string): Promise<OutlineRequest | undefined> {
  await mockLatency()
  return get<OutlineRequest>(id, requestStore)
}

/**
 * 读取询价的生成文件。
 */
export async function getOutlineRequestFiles(id: string): Promise<OutlineRequestFiles | undefined> {
  return get<OutlineRequestFiles>(id, fileStore)
}

async function updateRequest(id: string, patch: Partial<OutlineRequest>): Promise<OutlineRequest> {
  const request = await get<OutlineRequest>(id, requestStore)
  if (!request) throw new Error('Outline request not found')
  const updated: OutlineRequest = { ...request, ...patch, updatedAt: new Date().toISOString() }
  await set(id, updated, requestStore)
  return updated
}

/**
 * 技术评估并发送报价。
 */
export async function quoteOutlineRequest(
  id: string,
  quote: OutlineQuoteInput,
): Promise<OutlineRequest> {
  await mockLatency()
  return updateRequest(id, {
    quoteAmount: quote.amount,
    leadTimeDays: quote.leadTimeDays,
    difficulty: quote.difficulty,
    technicianNote: quote.note,
    status: OutlineRequestStatus.Quoted,
    quotedAt: new Date().toISOString(),
  } as Partial<OutlineRequest>)
}

/**
 * 用户接受报价。
 */
export async function acceptOutlineQuote(id: string): Promise<OutlineRequest> {
  await mockLatency()
  return updateRequest(id, { status: OutlineRequestStatus.Accepted })
}

/**
 * 用户模拟付款，生成轮廓订单号。
 */
export async function payOutlineRequest(id: string): Promise<OutlineRequest> {
  await mockLatency()
  const request = await get<OutlineRequest>(id, requestStore)
  if (!request) throw new Error('Outline request not found')
  const sequence = Math.floor(Math.random() * 90000) + 10000
  return updateRequest(id, {
    status: OutlineRequestStatus.Paid,
    orderNumber: `OUT-${sequence}`,
    paidAt: new Date().toISOString(),
  })
}

/**
 * 技术端更新后续状态。
 */
export async function updateOutlineRequestStatus(
  id: string,
  status: OutlineRequestStatus,
): Promise<OutlineRequest> {
  await mockLatency()
  return updateRequest(id, { status })
}
