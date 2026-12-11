/** 独立图片轮廓询价与报价类型。 */
import type { Currency } from './enums'

export enum OutlineDifficulty {
  Simple = 'simple',
  Medium = 'medium',
  Complex = 'complex',
}

export enum OutlineRequestStatus {
  Submitted = 'submitted',
  Reviewing = 'reviewing',
  Quoted = 'quoted',
  Rejected = 'rejected',
  Accepted = 'accepted',
  Paid = 'paid',
  InProduction = 'in_production',
  Completed = 'completed',
  Cancelled = 'cancelled',
}

export interface OutlineRequestHole {
  x: number
  y: number
  radius: number
}

export interface OutlineRequestParameters {
  threshold: number
  simplifyTolerance: number
  smoothness: number
  color: string
  lineWidth: number
  outerWidth: number
  rotation: number
  autoRotate: boolean
  trim: boolean
  preserveOriginalSize: boolean
  allSubjects: boolean
  hole: OutlineRequestHole | null
}

export interface OutlineRequestFiles {
  svg: string
  svgReal: string
  flippedSvg: string
  flippedSvgReal: string
  outerSvg: string
  flippedOuterSvg: string
  maskUrl: string
  innerUrl: string
  finalUrl: string
}

export interface OutlineRequest {
  id: string
  number: string
  userId?: string
  contactName: string
  contactEmail: string
  notes?: string
  sourceName: string
  previewUrl: string
  width: number
  height: number
  parameters: OutlineRequestParameters
  difficulty?: OutlineDifficulty
  quoteAmount?: number
  currency: Currency
  leadTimeDays?: number
  technicianNote?: string
  status: OutlineRequestStatus
  orderNumber?: string
  createdAt: string
  updatedAt: string
  quotedAt?: string
  paidAt?: string
}

export interface OutlineRequestQuery {
  userId?: string
  status?: OutlineRequestStatus | 'all'
  search?: string
}

export interface CreateOutlineRequestInput {
  userId?: string
  contactName: string
  contactEmail: string
  notes?: string
  sourceName: string
  previewUrl: string
  width: number
  height: number
  parameters: OutlineRequestParameters
  files: OutlineRequestFiles
}

export interface OutlineQuoteInput {
  amount: number
  leadTimeDays: number
  difficulty: OutlineDifficulty
  note?: string
}
