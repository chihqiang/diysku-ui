/** 设计导出工具。 */
import antonFont from '@fontsource/anton/files/anton-latin-400-normal.woff2?url'
import bebasFont from '@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff2?url'
import caveatFont from '@fontsource/caveat/files/caveat-latin-400-normal.woff2?url'
import caveatBoldFont from '@fontsource/caveat/files/caveat-latin-700-normal.woff2?url'
import frauncesFont from '@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2?url'
import manropeFont from '@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2?url'
import playfairFont from '@fontsource/playfair-display/files/playfair-display-latin-400-normal.woff2?url'
import playfairBoldFont from '@fontsource/playfair-display/files/playfair-display-latin-700-normal.woff2?url'
import playfairBlackFont from '@fontsource/playfair-display/files/playfair-display-latin-900-normal.woff2?url'
import spaceGroteskFont from '@fontsource/space-grotesk/files/space-grotesk-latin-400-normal.woff2?url'
import spaceGroteskBoldFont from '@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff2?url'
import libreBaskervilleFont from '@fontsource/libre-baskerville/files/libre-baskerville-latin-400-normal.woff2?url'
import libreBaskervilleBoldFont from '@fontsource/libre-baskerville/files/libre-baskerville-latin-700-normal.woff2?url'
import dmSerifFont from '@fontsource/dm-serif-display/files/dm-serif-display-latin-400-normal.woff2?url'
import { StaticCanvas } from 'fabric'

import type { DesignStageSnapshot, ProductStage, StudioExportOptions } from '@/types'
import { calculatePrintLayout } from '@/utils/print-layout'

const FONT_FACES: { family: string; url: string; weight: string }[] = [
  { family: 'Anton', url: antonFont, weight: '400' },
  { family: 'Bebas Neue', url: bebasFont, weight: '400' },
  { family: 'Caveat', url: caveatFont, weight: '400' },
  { family: 'Caveat', url: caveatBoldFont, weight: '700' },
  { family: 'Fraunces Variable', url: frauncesFont, weight: '100 900' },
  { family: 'Manrope Variable', url: manropeFont, weight: '100 900' },
  { family: 'Playfair Display', url: playfairFont, weight: '400' },
  { family: 'Playfair Display', url: playfairBoldFont, weight: '700' },
  { family: 'Playfair Display', url: playfairBlackFont, weight: '900' },
  { family: 'Space Grotesk', url: spaceGroteskFont, weight: '400' },
  { family: 'Space Grotesk', url: spaceGroteskBoldFont, weight: '700' },
  { family: 'Libre Baskerville', url: libreBaskervilleFont, weight: '400' },
  { family: 'Libre Baskerville', url: libreBaskervilleBoldFont, weight: '700' },
  { family: 'DM Serif Display', url: dmSerifFont, weight: '400' },
]

/**
 * 把网络字体转换为内联数据地址。
 */
async function fontToDataUrl(url: string): Promise<string> {
  const blob = await (await fetch(url)).blob()
  return await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

/**
 * 把所需字体转换为内联 CSS 文本。
 */
async function buildFontCss(families: Set<string>): Promise<string> {
  const faces = FONT_FACES.filter((face) => families.has(face.family))
  const rules = await Promise.all(
    faces.map(async (face) => {
      const dataUrl = await fontToDataUrl(face.url)
      return `@font-face{font-family:"${face.family}";src:url(${dataUrl}) format("woff2");font-weight:${face.weight};font-style:normal;font-display:block;}`
    }),
  )
  return rules.join('')
}

interface StageExportSource {
  stage: ProductStage
  snapshot: DesignStageSnapshot
}

interface PreparedStage {
  source: StageExportSource
  canvas: StaticCanvas
  print: { left: number; top: number; width: number; height: number }
  width: number
  height: number
}

/**
 * 加载图片地址并返回图片元素。
 */
function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error(`Could not load ${src}`))
    image.src = src
  })
}

/**
 * 把图片地址转换为内联数据地址。
 */
async function imageToDataUrl(src: string): Promise<string> {
  try {
    const response = await fetch(src)
    const blob = await response.blob()
    return await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(blob)
    })
  } catch {
    return src
  }
}

/**
 * 准备单个画布页面的导出资源。
 */
async function prepareStage(source: StageExportSource): Promise<PreparedStage> {
  const element = document.createElement('canvas')
  const width = source.snapshot.canvasWidth ?? 600
  const height = source.snapshot.canvasHeight ?? 600
  const canvas = new StaticCanvas(element, { width, height, backgroundColor: 'transparent' })
  await canvas.loadFromJSON(source.snapshot.canvas)
  await document.fonts.ready.catch(() => undefined)
  const textboxes = canvas.getObjects().filter((object) => object.type === 'textbox')
  for (const textbox of textboxes) {
    const text = textbox as unknown as {
      text?: string
      fontSize?: number
      fontFamily?: string
      initDimensions: () => void
    }
    await document.fonts
      .load(`${text.fontSize ?? 16}px "${text.fontFamily ?? 'Manrope Variable'}"`, text.text)
      .catch(() => undefined)
    text.initDimensions()
  }
  await new Promise((resolve) => requestAnimationFrame(resolve))
  canvas.requestRenderAll()
  const area = source.stage.printArea
  return {
    source,
    canvas,
    width,
    height,
    print: {
      left: area.x * width,
      top: area.y * height,
      width: area.width * width,
      height: area.height * height,
    },
  }
}

/**
 * 在印刷图上绘制裁切标记。
 */
function drawCropMarks(
  context: CanvasRenderingContext2D,
  left: number,
  top: number,
  width: number,
  height: number,
  margin: number,
  page?: { width: number; height: number },
): void {
  const gap = Math.max(3, margin * 0.12)
  const length = Math.max(8, margin * 0.62)
  context.save()
  context.strokeStyle = '#111111'
  context.lineWidth = Math.max(1, margin * 0.018)
  context.beginPath()
  if (page) {
    // Production marks run from the page edge towards the trim area.
    for (const x of [left, left + width]) {
      context.moveTo(x, 0)
      context.lineTo(x, top - gap)
      context.moveTo(x, page.height)
      context.lineTo(x, top + height + gap)
    }
    for (const y of [top, top + height]) {
      context.moveTo(0, y)
      context.lineTo(left - gap, y)
      context.moveTo(page.width, y)
      context.lineTo(left + width + gap, y)
    }
  } else {
    // Proof marks bracket the print area on the full product image.
    for (const x of [left, left + width]) {
      context.moveTo(x, top - gap)
      context.lineTo(x, top - gap - length)
      context.moveTo(x, top + height + gap)
      context.lineTo(x, top + height + gap + length)
    }
    for (const y of [top, top + height]) {
      context.moveTo(left - gap, y)
      context.lineTo(left - gap - length, y)
      context.moveTo(left + width + gap, y)
      context.lineTo(left + width + gap + length, y)
    }
  }
  context.stroke()
  context.setLineDash([Math.max(4, margin * 0.12), Math.max(4, margin * 0.12)])
  context.strokeRect(left, top, width, height)
  context.setLineDash([])
  context.restore()
}

/**
 * 把画布页面渲染为 PNG 图片。
 */
async function renderStagePng(
  prepared: PreparedStage,
  options: StudioExportOptions,
  includeMargin: boolean,
  drawMarks = true,
): Promise<{
  dataUrl: string
  width: number
  height: number
  trimWidth: number
  trimHeight: number
}> {
  const print = prepared.print
  const layout = calculatePrintLayout(print, options, includeMargin)
  const {
    trimWidth,
    trimHeight,
    bleedPx,
    marginPx,
    pageWidth,
    pageHeight,
    printLeft,
    printTop,
    scale,
  } = layout

  const output = document.createElement('canvas')
  output.width = pageWidth
  output.height = pageHeight
  const context = output.getContext('2d')
  if (!context) throw new Error('Canvas is not available')

  context.clearRect(0, 0, pageWidth, pageHeight)
  context.save()
  context.beginPath()
  context.rect(
    printLeft - bleedPx,
    printTop - bleedPx,
    trimWidth + bleedPx * 2,
    trimHeight + bleedPx * 2,
  )
  context.clip()

  if (options.includeBase) {
    const base = await loadHtmlImage(prepared.source.stage.imageUrl)
    context.drawImage(
      base,
      printLeft - bleedPx - print.left * scale,
      printTop - bleedPx - print.top * scale,
      prepared.width * scale,
      prepared.height * scale,
    )
  }

  const designUrl = prepared.canvas.toDataURL({ format: 'png', multiplier: scale })
  const design = await loadHtmlImage(designUrl)
  context.drawImage(
    design,
    printLeft - bleedPx - print.left * scale,
    printTop - bleedPx - print.top * scale,
  )
  context.restore()

  if (includeMargin && options.cropMarks && drawMarks) {
    drawCropMarks(context, printLeft, printTop, trimWidth, trimHeight, marginPx, {
      width: pageWidth,
      height: pageHeight,
    })
  }

  return {
    dataUrl: output.toDataURL('image/png'),
    width: pageWidth,
    height: pageHeight,
    trimWidth,
    trimHeight,
  }
}

/**
 * 生成 SVG 格式的裁切标记。
 */
function svgCropMarks(
  print: { left: number; top: number; width: number; height: number },
  marginUnits: number,
  page?: { left: number; top: number; right: number; bottom: number },
): string {
  const gap = marginUnits * 0.12
  const length = marginUnits * 0.62
  const left = print.left
  const top = print.top
  const right = print.left + print.width
  const bottom = print.top + print.height
  if (page) {
    return [
      [left, page.top, left, top - gap],
      [right, page.top, right, top - gap],
      [left, page.bottom, left, bottom + gap],
      [right, page.bottom, right, bottom + gap],
      [page.left, top, left - gap, top],
      [page.left, bottom, left - gap, bottom],
      [page.right, top, right + gap, top],
      [page.right, bottom, right + gap, bottom],
    ]
      .map(([x1, y1, x2, y2]) => `M${x1} ${y1}L${x2} ${y2}`)
      .join('')
  }
  return [
    [left, top - gap, left, top - gap - length],
    [right, top - gap, right, top - gap - length],
    [left, bottom + gap, left, bottom + gap + length],
    [right, bottom + gap, right, bottom + gap + length],
    [left - gap, top, left - gap - length, top],
    [left - gap, bottom, left - gap - length, bottom],
    [right + gap, top, right + gap + length, top],
    [right + gap, bottom, right + gap + length, bottom],
  ]
    .map(([x1, y1, x2, y2]) => `M${x1} ${y1}L${x2} ${y2}`)
    .join('')
}

/**
 * 渲染完整商品样机预览：保留整个商品图，而不是只截取打印区域。
 */
async function renderStageMockup(
  prepared: PreparedStage,
  options: StudioExportOptions,
): Promise<{ dataUrl: string; width: number; height: number; widthCm: number; heightCm: number }> {
  const physicalWidthCm = options.unit === 'cm' ? options.width : options.width * 2.54
  const widthCm = (physicalWidthCm / prepared.print.width) * prepared.width
  const heightCm = (physicalWidthCm / prepared.print.width) * prepared.height
  const requestedScale =
    ((physicalWidthCm / 2.54) * options.dpi) / Math.max(1, prepared.print.width)
  const scale = Math.max(1, Math.min(4, requestedScale))
  const width = Math.max(1, Math.round(prepared.width * scale))
  const height = Math.max(1, Math.round(prepared.height * scale))
  const output = document.createElement('canvas')
  output.width = width
  output.height = height
  const context = output.getContext('2d')
  if (!context) throw new Error('Canvas is not available')

  const base = await loadHtmlImage(prepared.source.stage.imageUrl)
  context.drawImage(base, 0, 0, width, height)
  const design = await loadHtmlImage(
    prepared.canvas.toDataURL({ format: 'png', multiplier: scale }),
  )
  context.drawImage(design, 0, 0, width, height)

  if (options.cropMarks) {
    const markMargin = Math.max(8, prepared.print.width * scale * 0.06)
    drawCropMarks(
      context,
      prepared.print.left * scale,
      prepared.print.top * scale,
      prepared.print.width * scale,
      prepared.print.height * scale,
      markMargin,
    )
  }

  return {
    dataUrl: output.toDataURL('image/png'),
    width,
    height,
    widthCm,
    heightCm,
  }
}

/**
 * 生成完整商品样机的 SVG 预览。
 */
async function renderStageMockupSvg(
  prepared: PreparedStage,
  options: StudioExportOptions,
): Promise<string> {
  const physicalWidthCm = options.unit === 'cm' ? options.width : options.width * 2.54
  const widthCm = (physicalWidthCm / prepared.print.width) * prepared.width
  const heightCm = (physicalWidthCm / prepared.print.width) * prepared.height
  const base = await imageToDataUrl(prepared.source.stage.imageUrl)
  const clipId = `proof-${Math.random().toString(36).slice(2, 8)}`
  const clip = `<clipPath id="${clipId}"><rect x="${prepared.print.left}" y="${prepared.print.top}" width="${prepared.print.width}" height="${prepared.print.height}"/></clipPath>`
  const hasPathText = prepared.canvas
    .getObjects()
    .some((object) => object.type === 'text' && Boolean((object as { path?: unknown }).path))
  if (hasPathText) {
    const rendered = await renderStageMockup(prepared, options)
    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${widthCm}cm" height="${heightCm}cm" viewBox="0 0 ${rendered.width} ${rendered.height}">
<image x="0" y="0" width="${rendered.width}" height="${rendered.height}" href="${rendered.dataUrl}"/>
</svg>`
  }
  const raw = prepared.canvas.toSVG({ suppressPreamble: true })
  const inner = raw.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')
  const families = new Set(
    prepared.canvas
      .getObjects()
      .filter((object) => object.type === 'textbox')
      .map((object) => String((object as { fontFamily?: string }).fontFamily ?? ''))
      .filter(Boolean),
  )
  const fontCss = await buildFontCss(families)
  const marks = options.cropMarks
    ? svgCropMarks(prepared.print, Math.max(2, prepared.print.width * 0.06))
    : ''
  const markPath = marks
    ? `<path d="${marks}" fill="none" stroke="#111111" stroke-width="${Math.max(0.5, prepared.print.width * 0.001)}"/><rect x="${prepared.print.left}" y="${prepared.print.top}" width="${prepared.print.width}" height="${prepared.print.height}" fill="none" stroke="#111111" stroke-width="${Math.max(0.35, prepared.print.width * 0.0007)}" stroke-dasharray="${Math.max(2, prepared.print.width * 0.01)} ${Math.max(2, prepared.print.width * 0.01)}"/>`
    : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${widthCm}cm" height="${heightCm}cm" viewBox="0 0 ${prepared.width} ${prepared.height}">
<defs><style>${fontCss}</style>${clip}</defs>
<image x="0" y="0" width="${prepared.width}" height="${prepared.height}" preserveAspectRatio="xMidYMid meet" href="${base}"/>
<g clip-path="url(#${clipId})">${inner}</g>
${markPath}
</svg>`
}

async function exportMockupStages(
  prepared: PreparedStage[],
  options: StudioExportOptions,
  baseName: string,
): Promise<void> {
  if (options.format === 'pdf') {
    const { PDFDocument } = await import('pdf-lib')
    const pdf = await PDFDocument.create()
    for (const stage of prepared) {
      const rendered = await renderStageMockup(stage, options)
      const png = await pdf.embedPng(rendered.dataUrl)
      const page = pdf.addPage([(rendered.widthCm / 2.54) * 72, (rendered.heightCm / 2.54) * 72])
      page.drawImage(png, {
        x: 0,
        y: 0,
        width: page.getWidth(),
        height: page.getHeight(),
      })
    }
    const bytes = await pdf.save()
    downloadBlob(new Blob([bytes as BlobPart], { type: 'application/pdf' }), `${baseName}.pdf`)
    return
  }

  for (const stage of prepared) {
    const suffix = prepared.length > 1 ? `-${safeName(stage.source.stage.name)}` : ''
    if (options.format === 'svg') {
      const svg = await renderStageMockupSvg(stage, options)
      downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), `${baseName}${suffix}.svg`)
    } else {
      const rendered = await renderStageMockup(stage, options)
      downloadBlob(await (await fetch(rendered.dataUrl)).blob(), `${baseName}${suffix}.png`)
    }
    if (prepared.length > 1) await new Promise((resolve) => setTimeout(resolve, 250))
  }
}

/**
 * 把画布页面渲染为 SVG 文本。
 */
async function renderStageSvg(
  prepared: PreparedStage,
  options: StudioExportOptions,
  includeFontCss = true,
): Promise<string> {
  const print = prepared.print
  const physicalWidthCm = options.unit === 'cm' ? options.width : options.width * 2.54
  const physicalHeightCm = physicalWidthCm / (print.width / print.height)
  const bleed = options.bleed / 10
  const margin = options.cropMarks ? 0.8 : 0
  const pageWidthCm = physicalWidthCm + bleed * 2 + margin * 2
  const pageHeightCm = physicalHeightCm + bleed * 2 + margin * 2
  const bleedUnits = (bleed / physicalWidthCm) * print.width
  const marginUnits = (margin / physicalWidthCm) * print.width
  const viewBox = {
    x: print.left - bleedUnits - marginUnits,
    y: print.top - bleedUnits - marginUnits,
    width: print.width + (bleedUnits + marginUnits) * 2,
    height: print.height + (bleedUnits + marginUnits) * 2,
  }
  const clipId = `trim-${Math.random().toString(36).slice(2, 8)}`
  const clipX = print.left - bleedUnits
  const clipY = print.top - bleedUnits
  const clipW = print.width + bleedUnits * 2
  const clipH = print.height + bleedUnits * 2
  const base = options.includeBase ? await imageToDataUrl(prepared.source.stage.imageUrl) : ''
  const baseImage = base
    ? `<image x="${-print.left}" y="${-print.top}" width="${prepared.width}" height="${prepared.height}" preserveAspectRatio="xMidYMid meet" href="${base}"/>`
    : ''
  const marks = options.cropMarks
    ? svgCropMarks(print, marginUnits, {
        left: viewBox.x,
        top: viewBox.y,
        right: viewBox.x + viewBox.width,
        bottom: viewBox.y + viewBox.height,
      })
    : ''
  const defs = `<clipPath id="${clipId}"><rect x="${clipX}" y="${clipY}" width="${clipW}" height="${clipH}"/></clipPath>`
  const markPath = marks
    ? `<path d="${marks}" fill="none" stroke="#111111" stroke-width="${Math.max(0.5, marginUnits * 0.018)}"/><rect x="${print.left}" y="${print.top}" width="${print.width}" height="${print.height}" fill="none" stroke="#111111" stroke-width="${Math.max(0.35, marginUnits * 0.01)}" stroke-dasharray="${Math.max(2, marginUnits * 0.1)} ${Math.max(2, marginUnits * 0.1)}"/>`
    : ''
  const hasPathText = prepared.canvas
    .getObjects()
    .some((object) => object.type === 'text' && Boolean((object as { path?: unknown }).path))

  if (hasPathText) {
    // Fabric 对路径文字的 SVG 支持尚不稳定，因此嵌入与 PNG/PDF 相同的高清位图，
    // 以保证 SVG 文件有效。
    const rendered = await renderStagePng(prepared, options, true, true)
    const widthCm = (rendered.width / options.dpi) * 2.54
    const heightCm = (rendered.height / options.dpi) * 2.54
    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${widthCm}cm" height="${heightCm}cm" viewBox="0 0 ${rendered.width} ${rendered.height}">
<image x="0" y="0" width="${rendered.width}" height="${rendered.height}" href="${rendered.dataUrl}"/>
</svg>`
  }

  const raw = prepared.canvas.toSVG({ suppressPreamble: true })
  const inner = raw.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')
  const families = new Set(
    prepared.canvas
      .getObjects()
      .filter((object) => object.type === 'textbox')
      .map((object) => String((object as { fontFamily?: string }).fontFamily ?? ''))
      .filter(Boolean),
  )
  const fontCss = includeFontCss ? await buildFontCss(families) : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${pageWidthCm}cm" height="${pageHeightCm}cm" viewBox="${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}">
<defs><style>${fontCss}</style>${defs}</defs>
<g clip-path="url(#${clipId})">${baseImage}${inner}</g>
${markPath}
</svg>`
}

/**
 * 把二进制数据保存为下载文件。
 */
function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}

/**
 * 清理文件名中的非法字符。
 */
function safeName(value: string): string {
  return (
    value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
      .replace(/^-|-$/g, '') || 'design'
  )
}

/**
 * 判断设计中是否含有 PDF 不支持的效果。
 */
function hasUnsupportedPdfEffects(prepared: PreparedStage): boolean {
  return prepared.canvas.getObjects().some((object) => {
    const typed = object as unknown as {
      path?: unknown
      clipPath?: unknown
      filters?: unknown[]
    }
    return Boolean(typed.path || typed.clipPath || (typed.filters && typed.filters.length))
  })
}

/**
 * 导出包含矢量内容的 PDF 文件。
 */
async function exportVectorPdf(
  prepared: PreparedStage[],
  options: StudioExportOptions,
  filename: string,
): Promise<void> {
  const { jsPDF } = await import('jspdf')
  await import('svg2pdf.js')
  const pageSize = (stage: PreparedStage): { width: number; height: number } => {
    const layout = calculatePrintLayout(stage.print, options, true)
    return {
      width: (layout.pageWidth / options.dpi) * 72,
      height: (layout.pageHeight / options.dpi) * 72,
    }
  }
  const first = pageSize(prepared[0]!)
  const doc = new jsPDF({
    orientation: first.width >= first.height ? 'landscape' : 'portrait',
    unit: 'pt',
    format: [first.width, first.height],
    compress: true,
  }) as InstanceType<typeof jsPDF> & {
    svg: (
      element: Element,
      options: { x: number; y: number; width: number; height: number },
    ) => Promise<void>
  }
  const { registerPdfFonts } = await import('@/utils/pdf-fonts')
  await registerPdfFonts(doc)

  for (let index = 0; index < prepared.length; index += 1) {
    const stage = prepared[index]!
    const size = pageSize(stage)
    if (index > 0)
      doc.addPage([size.width, size.height], size.width >= size.height ? 'landscape' : 'portrait')
    const svg = await renderStageSvg(stage, options, false)
    const element = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement
    await doc.svg(element, { x: 0, y: 0, width: size.width, height: size.height })
  }

  downloadBlob(doc.output('blob'), filename)
}

/**
 * 把设计的所有画布页面导出为图片或 PDF。
 */
export async function exportStudioStages(
  sources: StageExportSource[],
  options: StudioExportOptions,
  designName: string,
): Promise<number> {
  if (!sources.length) return 0
  await document.fonts.ready.catch(() => undefined)
  const prepared = await Promise.all(sources.map(prepareStage))
  const baseName = safeName(designName)

  try {
    if (options.includeBase) {
      await exportMockupStages(prepared, options, baseName)
      return prepared.length
    }

    if (options.format === 'pdf') {
      const canUseVector = prepared.every((stage) => !hasUnsupportedPdfEffects(stage))
      if (canUseVector) {
        try {
          await exportVectorPdf(prepared, options, `${baseName}.pdf`)
          return prepared.length
        } catch {
          // SVG 转换失败时回退到下方的位图 PDF 流程。
        }
      }

      const { PDFDocument, rgb } = await import('pdf-lib')
      const pdf = await PDFDocument.create()
      for (const stage of prepared) {
        const rendered = await renderStagePng(stage, options, true, false)
        const png = await pdf.embedPng(rendered.dataUrl)
        const pointsPerCm = 72 / 2.54
        const pageWidthPoints = (rendered.width / options.dpi) * 72
        const pageHeightPoints = (rendered.height / options.dpi) * 72
        const page = pdf.addPage([pageWidthPoints, pageHeightPoints])
        page.drawImage(png, {
          x: 0,
          y: 0,
          width: pageWidthPoints,
          height: pageHeightPoints,
        })
        if (options.cropMarks) {
          const marginPoints = (8 / 10) * pointsPerCm
          const bleedPoints = (options.bleed / 10) * pointsPerCm
          const trimWidthPoints = (rendered.trimWidth / options.dpi) * 72
          const trimHeightPoints = (rendered.trimHeight / options.dpi) * 72
          const left = marginPoints + bleedPoints
          const top = marginPoints + bleedPoints
          const gap = marginPoints * 0.12
          const stroke = rgb(0.07, 0.07, 0.07)
          const lines = [
            [left, 0, left, top - gap],
            [left + trimWidthPoints, 0, left + trimWidthPoints, top - gap],
            [left, pageHeightPoints, left, top + trimHeightPoints + gap],
            [
              left + trimWidthPoints,
              pageHeightPoints,
              left + trimWidthPoints,
              top + trimHeightPoints + gap,
            ],
            [0, top, left - gap, top],
            [0, top + trimHeightPoints, left - gap, top + trimHeightPoints],
            [pageWidthPoints, top, left + trimWidthPoints + gap, top],
            [
              pageWidthPoints,
              top + trimHeightPoints,
              left + trimWidthPoints + gap,
              top + trimHeightPoints,
            ],
          ]
          for (const [x1, y1, x2, y2] of lines) {
            page.drawLine({
              start: { x: x1, y: pageHeightPoints - y1 },
              end: { x: x2, y: pageHeightPoints - y2 },
              thickness: 0.5,
              color: stroke,
            })
          }
        }
      }
      const bytes = await pdf.save()
      downloadBlob(new Blob([bytes as BlobPart], { type: 'application/pdf' }), `${baseName}.pdf`)
      return prepared.length
    }

    if (options.format === 'svg') {
      for (const stage of prepared) {
        const svg = await renderStageSvg(stage, options)
        const suffix = prepared.length > 1 ? `-${safeName(stage.source.stage.name)}` : ''
        downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), `${baseName}${suffix}.svg`)
        if (prepared.length > 1) await new Promise((resolve) => setTimeout(resolve, 250))
      }
      return prepared.length
    }

    for (const stage of prepared) {
      const rendered = await renderStagePng(stage, options, true, true)
      const suffix = prepared.length > 1 ? `-${safeName(stage.source.stage.name)}` : ''
      downloadBlob(await (await fetch(rendered.dataUrl)).blob(), `${baseName}${suffix}.png`)
      if (prepared.length > 1) await new Promise((resolve) => setTimeout(resolve, 250))
    }
    return prepared.length
  } finally {
    for (const stage of prepared) stage.canvas.dispose()
  }
}
