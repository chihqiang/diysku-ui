/** 纯前端图片轮廓提取工具。 */

export interface OutlinePoint {
  x: number
  y: number
}

export interface OutlineHole {
  /** 归一化中心 x。 */
  x: number
  /** 归一化中心 y。 */
  y: number
  /** 相对短边的半径。 */
  radius: number
}

export interface OutlineOptions {
  /** Alpha 二值化阈值。 */
  threshold: number
  /** RDP 简化容差。 */
  simplifyTolerance: number
  /** 0–1 的曲线平滑强度。 */
  smoothness: number
  /** 轮廓颜色。 */
  color: string
  /** 轮廓线宽（像素）。 */
  lineWidth: number
  /** 外扩距离（像素），0 表示不生成外扩轮廓。 */
  outerWidth: number
  /** 可选孔洞。 */
  hole: OutlineHole | null
  /** 整体旋转角度（度）。 */
  rotation: number
  /** 是否根据孔洞自动旋转。 */
  autoRotate: boolean
  /** 是否裁切轮廓外的透明空白。 */
  trim: boolean
  /** 是否保持原始像素尺寸。 */
  preserveOriginalSize: boolean
  /** 是否保留所有独立主体。 */
  allSubjects: boolean
}

export interface OutlineResult {
  width: number
  height: number
  bounds: { x: number; y: number; width: number; height: number }
  points: OutlinePoint[]
  path: string
  svg: string
  svgReal: string
  flippedSvgReal: string
  flippedSvg: string
  outerPath: string
  outerSvg: string
  flippedOuterSvg: string
  previewUrl: string
  maskUrl: string
  innerUrl: string
  finalUrl: string
}

export const DEFAULT_OUTLINE_OPTIONS: OutlineOptions = {
  threshold: 10,
  simplifyTolerance: 1.4,
  smoothness: 0.65,
  color: '#ff00ff',
  lineWidth: 3,
  outerWidth: 0,
  hole: null,
  rotation: 0,
  autoRotate: false,
  trim: true,
  preserveOriginalSize: false,
  allSubjects: false,
}

interface OutlineCache {
  key: string
  source: HTMLCanvasElement
  width: number
  height: number
  loops: OutlinePoint[][]
}

const outlineCache = new WeakMap<File, OutlineCache>()

const MAX_DIMENSION = 1600
const MAX_ORIGINAL_DIMENSION = 3000

function imageLimits(): { defaultMax: number; originalMax: number } {
  const navigatorWithMemory = navigator as Navigator & { deviceMemory?: number }
  const memory = navigatorWithMemory.deviceMemory ?? 8
  const compact = window.innerWidth < 768 || memory <= 4
  return compact
    ? { defaultMax: 1200, originalMax: 2000 }
    : { defaultMax: MAX_DIMENSION, originalMax: MAX_ORIGINAL_DIMENSION }
}

function canvasOf(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

function contextOf(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas is not available')
  return context
}

function distanceToSegment(point: OutlinePoint, a: OutlinePoint, b: OutlinePoint): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  if (dx === 0 && dy === 0) return Math.hypot(point.x - a.x, point.y - a.y)
  const t = Math.max(
    0,
    Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy)),
  )
  return Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy))
}

/** Ramer–Douglas–Peucker 简化。 */
function simplify(points: OutlinePoint[], tolerance: number): OutlinePoint[] {
  if (points.length <= 3) return points
  let farthest = 0
  let maxDistance = 0
  for (let index = 1; index < points.length - 1; index += 1) {
    const distance = distanceToSegment(points[index]!, points[0]!, points[points.length - 1]!)
    if (distance > maxDistance) {
      maxDistance = distance
      farthest = index
    }
  }
  if (maxDistance <= tolerance) return [points[0]!, points[points.length - 1]!]
  const left = simplify(points.slice(0, farthest + 1), tolerance)
  const right = simplify(points.slice(farthest), tolerance)
  return [...left.slice(0, -1), ...right]
}

function simplifyClosed(points: OutlinePoint[], tolerance: number): OutlinePoint[] {
  if (points.length <= 4) return points
  const closed = [...points, points[0]!]
  return simplify(closed, tolerance).slice(0, -1)
}

function polygonArea(points: OutlinePoint[]): number {
  let area = 0
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index]!
    const next = points[(index + 1) % points.length]!
    area += current.x * next.y - next.x * current.y
  }
  return Math.abs(area / 2)
}

function pointKey(x: number, y: number): string {
  return `${x},${y}`
}

/**
 * 从一个二值 alpha 图提取所有边界环，并返回面积最大的外轮廓。
 * 这里是纯 JS 的“像素边界”算法，不依赖 OpenCV。
 */
function signedArea(points: OutlinePoint[]): number {
  let area = 0
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index]!
    const next = points[(index + 1) % points.length]!
    area += current.x * next.y - next.x * current.y
  }
  return area / 2
}

function extractLoops(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  threshold: number,
): OutlinePoint[][] {
  const foreground = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= width || y >= height) return false
    return data[(y * width + x) * 4 + 3]! > threshold
  }

  const edges = new Map<string, OutlinePoint[]>()
  const addEdge = (from: OutlinePoint, to: OutlinePoint): void => {
    const key = pointKey(from.x, from.y)
    const list = edges.get(key)
    if (list) list.push(to)
    else edges.set(key, [to])
  }

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (!foreground(x, y)) continue
      if (!foreground(x, y - 1)) addEdge({ x, y }, { x: x + 1, y })
      if (!foreground(x + 1, y)) addEdge({ x: x + 1, y }, { x: x + 1, y: y + 1 })
      if (!foreground(x, y + 1)) addEdge({ x: x + 1, y: y + 1 }, { x, y: y + 1 })
      if (!foreground(x - 1, y)) addEdge({ x, y: y + 1 }, { x, y })
    }
  }

  const loops: OutlinePoint[][] = []
  const visitedStarts = new Set<string>()
  const minArea = Math.max(8, width * height * 0.00002)

  for (const startKey of edges.keys()) {
    if (visitedStarts.has(startKey)) continue
    const [sx, sy] = startKey.split(',').map(Number) as [number, number]
    const start = { x: sx, y: sy }
    const loop: OutlinePoint[] = [start]
    let current = start
    let guard = 0
    let closed = false

    while (guard < width * height * 8) {
      guard += 1
      const outgoing = edges.get(pointKey(current.x, current.y))
      if (!outgoing || outgoing.length === 0) break
      const next = outgoing.shift()!
      visitedStarts.add(pointKey(current.x, current.y))
      current = next
      if (current.x === start.x && current.y === start.y) {
        closed = true
        break
      }
      loop.push(current)
    }

    if (!closed || loop.length < 8) continue
    const area = signedArea(loop)
    // Only outer loops; holes have the opposite winding.
    if (area <= 0 || area < minArea) continue
    loops.push(loop)
  }

  return loops.sort((a, b) => polygonArea(b) - polygonArea(a))
}

function smoothPath(points: OutlinePoint[], smoothness: number): string {
  if (points.length < 3) return ''
  const tension = Math.max(0, Math.min(1, smoothness)) * 0.95
  let path = `M ${points[0]!.x.toFixed(2)} ${points[0]!.y.toFixed(2)}`
  for (let index = 0; index < points.length; index += 1) {
    const p0 = points[(index - 1 + points.length) % points.length]!
    const p1 = points[index]!
    const p2 = points[(index + 1) % points.length]!
    const p3 = points[(index + 2) % points.length]!
    const c1x = p1.x + ((p2.x - p0.x) / 6) * tension
    const c1y = p1.y + ((p2.y - p0.y) / 6) * tension
    const c2x = p2.x - ((p3.x - p1.x) / 6) * tension
    const c2y = p2.y - ((p3.y - p1.y) / 6) * tension
    path += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`
  }
  return `${path} Z`
}

function holeGeometry(
  hole: OutlineHole,
  width: number,
  height: number,
): { cx: number; cy: number; radius: number } {
  return {
    cx: hole.x * width,
    cy: hole.y * height,
    radius: Math.max(1, hole.radius * Math.min(width, height)),
  }
}

function rotatePoint(
  point: OutlinePoint,
  width: number,
  height: number,
  radians: number,
): OutlinePoint {
  if (radians === 0) return point
  const cx = width / 2
  const cy = height / 2
  const dx = point.x - cx
  const dy = point.y - cy
  return {
    x: cx + dx * Math.cos(radians) - dy * Math.sin(radians),
    y: cy + dx * Math.sin(radians) + dy * Math.cos(radians),
  }
}

function rotateHole(hole: OutlineHole | null, radians: number): OutlineHole | null {
  if (!hole || radians === 0) return hole
  const cx = 0.5
  const cy = 0.5
  const dx = hole.x - cx
  const dy = hole.y - cy
  return {
    ...hole,
    x: cx + dx * Math.cos(radians) - dy * Math.sin(radians),
    y: cy + dx * Math.sin(radians) + dy * Math.cos(radians),
  }
}

function rotatedSource(
  source: HTMLCanvasElement,
  width: number,
  height: number,
  degrees: number,
): HTMLCanvasElement {
  if (!degrees) return source
  const output = canvasOf(width, height)
  const context = contextOf(output)
  context.translate(width / 2, height / 2)
  context.rotate((degrees * Math.PI) / 180)
  context.drawImage(source, -width / 2, -height / 2)
  return output
}

function drawHole(
  context: CanvasRenderingContext2D,
  hole: OutlineHole,
  width: number,
  height: number,
  color?: string,
  lineWidth = 0,
): void {
  const geometry = holeGeometry(hole, width, height)
  context.save()
  context.beginPath()
  context.arc(geometry.cx, geometry.cy, geometry.radius, 0, Math.PI * 2)
  if (color) {
    context.strokeStyle = color
    context.lineWidth = lineWidth
    context.stroke()
  } else {
    context.globalCompositeOperation = 'destination-out'
    context.fill()
  }
  context.restore()
}

function drawOutline(
  context: CanvasRenderingContext2D,
  path: string,
  options: OutlineOptions,
): void {
  context.save()
  context.strokeStyle = options.color
  context.lineWidth = Math.max(0.5, options.lineWidth)
  context.lineJoin = 'round'
  context.lineCap = 'round'
  context.stroke(new Path2D(path))
  context.restore()
}

export interface OutlineTrace {
  points: OutlinePoint[]
  loops: OutlinePoint[][]
  path: string
  bounds: { x: number; y: number; width: number; height: number }
}

/**
 * 从 RGBA 像素数据中提取最大外轮廓。该函数不依赖 DOM，可在 Worker 中运行。
 */
export function buildOutlineTrace(loops: OutlinePoint[][], options: OutlineOptions): OutlineTrace {
  if (!loops.length) throw new Error('No opaque outline was found.')
  const traced = loops.map((loop) => {
    const simplified = simplifyClosed(loop, options.simplifyTolerance)
    return simplified.length >= 3 ? simplified : loop
  })
  const points = traced.flat()
  const xs = points.map((point) => point.x)
  const ys = points.map((point) => point.y)
  return {
    points,
    loops: traced,
    path: traced.map((loop) => smoothPath(loop, options.smoothness)).join(' '),
    bounds: {
      x: Math.min(...xs),
      y: Math.min(...ys),
      width: Math.max(...xs) - Math.min(...xs),
      height: Math.max(...ys) - Math.min(...ys),
    },
  }
}

function svgDocument(
  path: string,
  width: number,
  height: number,
  options: OutlineOptions,
  content = '',
): string {
  const hole = options.hole
    ? (() => {
        const geometry = holeGeometry(options.hole, width, height)
        return `<circle cx="${geometry.cx}" cy="${geometry.cy}" r="${geometry.radius}" fill="none" stroke="${options.color}" stroke-width="${options.lineWidth}"/>`
      })()
    : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  ${content}
  <path d="${path}" fill="none" stroke="${options.color}" stroke-width="${options.lineWidth}" stroke-linejoin="round" stroke-linecap="round"/>
  ${hole}
</svg>`
}

/**
 * 通过给轮廓加粗再重新追踪边界，得到近似外扩轮廓。
 */
function createOuterPath(
  path: string,
  points: OutlinePoint[],
  width: number,
  height: number,
  options: OutlineOptions,
): string {
  if (options.outerWidth <= 0) return ''
  const mask = canvasOf(width, height)
  const context = contextOf(mask)
  context.strokeStyle = '#ffffff'
  context.fillStyle = '#ffffff'
  context.lineWidth = options.outerWidth * 2
  context.lineJoin = 'round'
  context.lineCap = 'round'
  context.stroke(new Path2D(path))
  context.fill(new Path2D(path))
  const data = context.getImageData(0, 0, width, height).data
  const loops = extractLoops(data, width, height, 10)
  if (!loops.length) return ''
  const selected = options.allSubjects ? loops : loops.slice(0, 1)
  return selected
    .map(
      (loop) =>
        smoothPath(simplifyClosed(loop, options.simplifyTolerance), options.smoothness) ||
        smoothPath(points, options.smoothness),
    )
    .join(' ')
}

function flippedSvgDocument(
  path: string,
  width: number,
  height: number,
  options: OutlineOptions,
): string {
  const hole = options.hole
    ? (() => {
        const geometry = holeGeometry(options.hole, width, height)
        return `<circle cx="${geometry.cx}" cy="${geometry.cy}" r="${geometry.radius}" fill="none" stroke="${options.color}" stroke-width="${options.lineWidth}"/>`
      })()
    : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <g transform="translate(${width},0) scale(-1,1)">
    <path d="${path}" fill="none" stroke="${options.color}" stroke-width="${options.lineWidth}" stroke-linejoin="round" stroke-linecap="round"/>
    ${hole}
  </g>
</svg>`
}

function svgRealDocument(
  path: string,
  width: number,
  height: number,
  options: OutlineOptions,
  imageUrl: string,
  flipped = false,
): string {
  const transform = flipped ? ` transform="translate(${width},0) scale(-1,1)"` : ''
  const hole = options.hole
    ? (() => {
        const geometry = holeGeometry(options.hole, width, height)
        return `<circle cx="${geometry.cx}" cy="${geometry.cy}" r="${geometry.radius}" fill="none" stroke="${options.color}" stroke-width="${options.lineWidth}"/>`
      })()
    : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <g${transform}>
    <image x="0" y="0" width="${width}" height="${height}" href="${imageUrl}"/>
    <path d="${path}" fill="none" stroke="${options.color}" stroke-width="${options.lineWidth}" stroke-linejoin="round" stroke-linecap="round"/>
    ${hole}
  </g>
</svg>`
}

function polygonCentroid(points: OutlinePoint[]): OutlinePoint {
  let area = 0
  let x = 0
  let y = 0
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index]!
    const next = points[(index + 1) % points.length]!
    const cross = current.x * next.y - next.x * current.y
    area += cross
    x += (current.x + next.x) * cross
    y += (current.y + next.y) * cross
  }
  if (Math.abs(area) < 1e-6) {
    return {
      x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
      y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
    }
  }
  return { x: x / (3 * area), y: y / (3 * area) }
}

function automaticRotation(
  points: OutlinePoint[],
  width: number,
  height: number,
  hole: OutlineHole | null,
  fallback: number,
  enabled: boolean,
): number {
  if (!enabled || !hole) return fallback
  const centroid = polygonCentroid(points)
  const holeX = hole.x * width
  const holeY = hole.y * height
  return -Math.atan2(centroid.x - holeX, centroid.y - holeY) * (180 / Math.PI)
}

/**
 * 从图片文件提取轮廓，生成 SVG、mask、final 预览。
 */
export function hasOutlineCache(file: File, options: OutlineOptions): boolean {
  return (
    outlineCache.get(file)?.key ===
    `${options.preserveOriginalSize}:${options.threshold}:${options.allSubjects}`
  )
}

export async function createImageOutline(
  file: File,
  options: OutlineOptions = DEFAULT_OUTLINE_OPTIONS,
): Promise<OutlineResult> {
  const cacheKey = `${options.preserveOriginalSize}:${options.threshold}:${options.allSubjects}`
  let cached = outlineCache.get(file)
  let source: HTMLCanvasElement
  let width: number
  let height: number
  let loops: OutlinePoint[][]

  if (cached?.key === cacheKey) {
    source = cached.source
    width = cached.width
    height = cached.height
    loops = cached.loops
  } else {
    const bitmap = await createImageBitmap(file)
    const originalMax = Math.max(bitmap.width, bitmap.height)
    const limits = imageLimits()
    if (options.preserveOriginalSize && originalMax > limits.originalMax) {
      bitmap.close()
      throw new Error('IMAGE_TOO_LARGE')
    }
    const maxDimension = options.preserveOriginalSize ? limits.originalMax : limits.defaultMax
    const scale = Math.min(1, maxDimension / originalMax)
    width = Math.max(1, Math.round(bitmap.width * scale))
    height = Math.max(1, Math.round(bitmap.height * scale))
    source = canvasOf(width, height)
    const sourceContext = contextOf(source)
    sourceContext.drawImage(bitmap, 0, 0, width, height)
    bitmap.close()

    const imageData = sourceContext.getImageData(0, 0, width, height)
    let hasAlpha = false
    for (let index = 3; index < imageData.data.length; index += 4) {
      if (imageData.data[index]! < 250) {
        hasAlpha = true
        break
      }
    }
    if (!hasAlpha) throw new Error('NO_ALPHA')

    const { extractLoopsWithOpenCv } = await import('@/utils/opencv-outline')
    loops = await extractLoopsWithOpenCv(imageData.data, width, height, { ...options })
    outlineCache.set(file, { key: cacheKey, source, width, height, loops })
    cached = outlineCache.get(file)
  }

  const trace = buildOutlineTrace(loops, options)
  const rotation = automaticRotation(
    trace.points,
    width,
    height,
    options.hole,
    options.rotation,
    options.autoRotate,
  )
  const radians = (rotation * Math.PI) / 180
  const rotatedLoops = trace.loops.map((loop) =>
    loop.map((point) => rotatePoint(point, width, height, radians)),
  )
  const rotatedPoints = rotatedLoops.flat()
  const rotatedHole = rotateHole(options.hole, radians)

  const rawXs = rotatedPoints.map((point) => point.x)
  const rawYs = rotatedPoints.map((point) => point.y)
  const rawBounds = {
    x: Math.min(...rawXs),
    y: Math.min(...rawYs),
    width: Math.max(...rawXs) - Math.min(...rawXs),
    height: Math.max(...rawYs) - Math.min(...rawYs),
  }
  const padding = 20
  const crop = options.trim
    ? {
        x: Math.max(0, Math.floor(rawBounds.x - padding)),
        y: Math.max(0, Math.floor(rawBounds.y - padding)),
        width: 0,
        height: 0,
      }
    : { x: 0, y: 0, width, height }
  if (options.trim) {
    crop.width = Math.min(width, Math.ceil(rawBounds.x + rawBounds.width + padding)) - crop.x
    crop.height = Math.min(height, Math.ceil(rawBounds.y + rawBounds.height + padding)) - crop.y
    crop.width = Math.max(1, crop.width)
    crop.height = Math.max(1, crop.height)
  }
  const outputWidth = crop.width
  const outputHeight = crop.height
  const points = rotatedPoints.map((point) => ({
    x: point.x - crop.x,
    y: point.y - crop.y,
  }))
  const path = rotatedLoops
    .map((loop) =>
      smoothPath(
        loop.map((point) => ({ x: point.x - crop.x, y: point.y - crop.y })),
        options.smoothness,
      ),
    )
    .join(' ')
  const absoluteHole = rotatedHole
    ? {
        x: rotatedHole.x * width,
        y: rotatedHole.y * height,
        radius: rotatedHole.radius * Math.min(width, height),
      }
    : null
  const croppedHole: OutlineHole | null = absoluteHole
    ? {
        x: (absoluteHole.x - crop.x) / outputWidth,
        y: (absoluteHole.y - crop.y) / outputHeight,
        radius: absoluteHole.radius / Math.min(outputWidth, outputHeight),
      }
    : null
  const outputOptions: OutlineOptions = { ...options, hole: croppedHole }
  const bounds = { x: 0, y: 0, width: outputWidth, height: outputHeight }

  const rotated = rotatedSource(source, width, height, rotation)
  const croppedSource = canvasOf(outputWidth, outputHeight)
  contextOf(croppedSource).drawImage(rotated, -crop.x, -crop.y)
  const preview = canvasOf(outputWidth, outputHeight)
  const previewContext = contextOf(preview)
  previewContext.drawImage(croppedSource, 0, 0)
  if (croppedHole) drawHole(previewContext, croppedHole, outputWidth, outputHeight)
  drawOutline(previewContext, path, outputOptions)
  if (croppedHole)
    drawHole(
      previewContext,
      croppedHole,
      outputWidth,
      outputHeight,
      options.color,
      options.lineWidth,
    )

  const mask = canvasOf(outputWidth, outputHeight)
  const maskContext = contextOf(mask)
  maskContext.fillStyle = '#ffffff'
  maskContext.fill(new Path2D(path))
  maskContext.strokeStyle = '#ffffff'
  maskContext.lineWidth = Math.max(1, options.lineWidth)
  maskContext.stroke(new Path2D(path))
  if (croppedHole) drawHole(maskContext, croppedHole, outputWidth, outputHeight)

  const final = canvasOf(outputWidth, outputHeight)
  const finalContext = contextOf(final)
  finalContext.drawImage(croppedSource, 0, 0)
  if (croppedHole) drawHole(finalContext, croppedHole, outputWidth, outputHeight)
  drawOutline(finalContext, path, outputOptions)
  if (croppedHole)
    drawHole(finalContext, croppedHole, outputWidth, outputHeight, options.color, options.lineWidth)

  const inner = canvasOf(outputWidth, outputHeight)
  const innerContext = contextOf(inner)
  innerContext.drawImage(croppedSource, 0, 0)
  innerContext.globalCompositeOperation = 'destination-in'
  innerContext.fillStyle = '#ffffff'
  innerContext.fill(new Path2D(path))
  innerContext.globalCompositeOperation = 'source-over'
  if (croppedHole) drawHole(innerContext, croppedHole, outputWidth, outputHeight)

  const outerPath = createOuterPath(path, points, outputWidth, outputHeight, outputOptions)

  return {
    width: outputWidth,
    height: outputHeight,
    bounds,
    points,
    path,
    svg: svgDocument(path, outputWidth, outputHeight, outputOptions),
    svgReal: svgRealDocument(
      path,
      outputWidth,
      outputHeight,
      outputOptions,
      final.toDataURL('image/png'),
    ),
    flippedSvgReal: svgRealDocument(
      path,
      outputWidth,
      outputHeight,
      outputOptions,
      final.toDataURL('image/png'),
      true,
    ),
    flippedSvg: flippedSvgDocument(path, outputWidth, outputHeight, outputOptions),
    outerPath,
    outerSvg: outerPath ? svgDocument(outerPath, outputWidth, outputHeight, outputOptions) : '',
    flippedOuterSvg: outerPath
      ? flippedSvgDocument(outerPath, outputWidth, outputHeight, outputOptions)
      : '',
    previewUrl: preview.toDataURL('image/png'),
    maskUrl: mask.toDataURL('image/png'),
    innerUrl: inner.toDataURL('image/png'),
    finalUrl: final.toDataURL('image/png'),
  }
}

/** 下载 Blob 或 Data URL。 */
export function downloadOutlineFile(data: string | Blob, filename: string): void {
  const url = typeof data === 'string' ? data : URL.createObjectURL(data)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  if (typeof data !== 'string') setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] ?? ''
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index)
  return bytes
}

/** 把所有轮廓产物打包下载为 ZIP。 */
export async function downloadOutlineZip(result: OutlineResult, name: string): Promise<void> {
  const { zipSync, strToU8 } = await import('fflate')
  const files: Record<string, Uint8Array> = {
    'svg.svg': strToU8(result.svg),
    'svg_real.svg': strToU8(result.svgReal),
    'flipped_svg_real.svg': strToU8(result.flippedSvgReal),
    'flipped_svg.svg': strToU8(result.flippedSvg),
    'mask.png': dataUrlToBytes(result.maskUrl),
    'inner.png': dataUrlToBytes(result.innerUrl),
    'final.png': dataUrlToBytes(result.finalUrl),
  }
  if (result.outerSvg) {
    files['svg_real_outer.svg'] = strToU8(result.outerSvg)
    files['flipped_svg_outer.svg'] = strToU8(result.flippedOuterSvg)
  }
  const zipped = zipSync(files, { level: 6 })
  const url = URL.createObjectURL(new Blob([zipped as BlobPart], { type: 'application/zip' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${name}.zip`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
