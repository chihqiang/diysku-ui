import type {
  CreateOutlineRequestInput,
  OutlineQuoteInput,
  OutlineRequest,
  OutlineRequestFiles,
  OutlineRequestQuery,
  OutlineRequestStatus,
} from '@/types'

import { http } from '@/utils/http'

export function createOutlineRequest(input: CreateOutlineRequestInput): Promise<OutlineRequest> {
  return http.post<OutlineRequest>('/api/outline-requests', input)
}

export function listOutlineRequests(query: OutlineRequestQuery = {}): Promise<OutlineRequest[]> {
  return http.get<OutlineRequest[]>('/api/outline-requests', query as Record<string, unknown>)
}

export function getOutlineRequest(id: string): Promise<OutlineRequest | undefined> {
  return http.get<OutlineRequest | undefined>(`/api/outline-requests/${encodeURIComponent(id)}`)
}

export function getOutlineRequestFiles(id: string): Promise<OutlineRequestFiles | undefined> {
  return http.get<OutlineRequestFiles | undefined>(
    `/api/outline-requests/${encodeURIComponent(id)}/files`,
  )
}

export function quoteOutlineRequest(id: string, quote: OutlineQuoteInput): Promise<OutlineRequest> {
  return http.patch<OutlineRequest>(`/api/outline-requests/${encodeURIComponent(id)}/quote`, quote)
}

export function acceptOutlineQuote(id: string): Promise<OutlineRequest> {
  return http.patch<OutlineRequest>(`/api/outline-requests/${encodeURIComponent(id)}/accept`)
}

export function payOutlineRequest(id: string): Promise<OutlineRequest> {
  return http.patch<OutlineRequest>(`/api/outline-requests/${encodeURIComponent(id)}/pay`)
}

export function updateOutlineRequestStatus(
  id: string,
  status: OutlineRequestStatus,
): Promise<OutlineRequest> {
  return http.patch<OutlineRequest>(`/api/outline-requests/${encodeURIComponent(id)}/status`, {
    status,
  })
}
