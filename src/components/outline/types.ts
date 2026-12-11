export interface OutlineHoleState {
  enabled: boolean
  x: number
  y: number
  radius: number
}

export type OutlineDownloadKind =
  'svg' | 'mask' | 'final' | 'inner' | 'flipped' | 'outer' | 'flippedOuter'
