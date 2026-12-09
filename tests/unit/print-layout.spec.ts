import { describe, expect, it } from 'vitest'

import type { StudioExportOptions } from '@/types'
import { calculatePrintLayout } from '@/utils/print-layout'

const options: StudioExportOptions = {
  format: 'png',
  scope: 'current',
  includeBase: true,
  width: 30,
  unit: 'cm',
  dpi: 300,
  bleed: 0,
  cropMarks: false,
}

describe('calculatePrintLayout', () => {
  it('converts a 30 cm print width to 300 DPI pixels', () => {
    const layout = calculatePrintLayout({ width: 340, height: 500 }, options)
    expect(layout.trimWidth).toBe(3543)
    expect(layout.trimHeight).toBe(Math.round(((30 / 2.54) * 300) / (340 / 500)))
    expect(layout.pageWidth).toBe(3543)
    expect(layout.scale).toBeCloseTo(3543 / 340, 5)
  })

  it('adds bleed and crop-mark margins', () => {
    const layout = calculatePrintLayout(
      { width: 340, height: 500 },
      { ...options, bleed: 3, cropMarks: true },
    )
    const bleed = Math.round((3 / 25.4) * 300)
    const margin = Math.round((8 / 25.4) * 300)
    expect(layout.bleedPx).toBe(bleed)
    expect(layout.marginPx).toBe(margin)
    expect(layout.printLeft).toBe(margin + bleed)
    expect(layout.pageWidth).toBe(layout.trimWidth + bleed * 2 + margin * 2)
  })

  it('supports inch units and disables margins', () => {
    const layout = calculatePrintLayout(
      { width: 1, height: 1 },
      { ...options, width: 10, unit: 'in', dpi: 150, cropMarks: true },
      false,
    )
    expect(layout.physicalWidthCm).toBeCloseTo(25.4)
    expect(layout.trimWidth).toBe(1500)
    expect(layout.marginPx).toBe(0)
  })
})
