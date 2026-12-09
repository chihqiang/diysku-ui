/** 印刷版面计算工具。 */
import type { StudioExportOptions } from '@/types'

export interface PrintLayout {
  physicalWidthCm: number
  physicalHeightCm: number
  trimWidth: number
  trimHeight: number
  bleedPx: number
  marginPx: number
  pageWidth: number
  pageHeight: number
  printLeft: number
  printTop: number
  scale: number
}

/**
 * 计算印刷品的版面与裁切尺寸。
 */
export function calculatePrintLayout(
  print: { width: number; height: number },
  options: StudioExportOptions,
  includeMargin = true,
): PrintLayout {
  const physicalWidthCm = options.unit === 'cm' ? options.width : options.width * 2.54
  const physicalHeightCm = physicalWidthCm / (print.width / print.height)
  const dpi = options.dpi
  const trimWidth = Math.max(1, Math.round((physicalWidthCm / 2.54) * dpi))
  const trimHeight = Math.max(1, Math.round((physicalHeightCm / 2.54) * dpi))
  const bleedPx = Math.round((options.bleed / 25.4) * dpi)
  const marginPx = includeMargin && options.cropMarks ? Math.round((8 / 25.4) * dpi) : 0
  const printLeft = marginPx + bleedPx
  const printTop = marginPx + bleedPx

  return {
    physicalWidthCm,
    physicalHeightCm,
    trimWidth,
    trimHeight,
    bleedPx,
    marginPx,
    pageWidth: trimWidth + bleedPx * 2 + marginPx * 2,
    pageHeight: trimHeight + bleedPx * 2 + marginPx * 2,
    printLeft,
    printTop,
    scale: (trimWidth + bleedPx * 2) / print.width,
  }
}
