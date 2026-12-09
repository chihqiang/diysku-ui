/** 设计工作室画布组件，管理对象、历史记录与导出。 */
<script setup lang="ts">
import {
  ActiveSelection,
  Canvas,
  FabricObject,
  Circle,
  FabricImage,
  Group,
  Path,
  PencilBrush,
  Polygon,
  Rect,
  Text as FabricText,
  Textbox,
  Triangle,
  filters,
} from 'fabric'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import QRCode from 'qrcode'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import type {
  Clipart,
  DesignLayerSummary,
  DesignStageSnapshot,
  DesignTemplate,
  ImageMask,
  ProductStage,
  ShapeKind,
  StudioCanvasHandle,
  StudioGroupingState,
  StudioSelection,
} from '@/types'
import { DesignObjectKind, TextEffect } from '@/types'

type StudioObject = FabricObject & {
  layerId: string
  layerKind: DesignObjectKind
  displayName: string
  locked: boolean
  clipFill?: string
  fxBrightness?: number
  fxSaturation?: number
  fxContrast?: number
  maskKind?: ImageMask
  maskOriginalSrc?: string
  maskCrop?: { x: number; y: number; width: number; height: number }
  pathEffect?: TextEffect
  pathStrength?: number
}

const props = withDefaults(
  defineProps<{
    stage: ProductStage
    initialState?: DesignStageSnapshot | null
    showPrintArea?: boolean
    autoSnap?: boolean
    zoom?: number
  }>(),
  { initialState: null, showPrintArea: true, autoSnap: true, zoom: 1 },
)

const { t } = useI18n()

const emit = defineEmits<{
  layers: [layers: DesignLayerSummary[]]
  selection: [selection: StudioSelection | null]
  grouping: [state: StudioGroupingState]
  history: [state: { canUndo: boolean; canRedo: boolean }]
  dirty: []
  ready: [stageId: string]
}>()

const CUSTOM_PROPS = [
  'layerId',
  'layerKind',
  'displayName',
  'locked',
  'clipFill',
  'fxBrightness',
  'fxSaturation',
  'fxContrast',
  'maskKind',
  'maskOriginalSrc',
  'maskCrop',
  'pathEffect',
  'pathStrength',
]
const shapeNameKeys: Record<ShapeKind, string> = {
  rectangle: 'studio.rectangle',
  circle: 'studio.circle',
  triangle: 'studio.triangle',
  star: 'studio.star',
  line: 'studio.line',
  heart: 'studio.heart',
  hexagon: 'studio.hexagon',
  diamond: 'studio.diamond',
  arrow: 'studio.arrow',
  bubble: 'studio.bubble',
}

const shell = ref<HTMLDivElement | null>(null)
const canvasEl = ref<HTMLCanvasElement | null>(null)

const stageWidth = ref(0)
const stageHeight = ref(0)
const printLeft = ref(0)
const printTop = ref(0)
const printWidth = ref(0)
const printHeight = ref(0)
const selectedId = ref<string | null>(null)
const layers = ref<DesignLayerSummary[]>([])
const canUndo = ref(false)
const canRedo = ref(false)

let canvas: Canvas | null = null
let imageElement: HTMLImageElement | null = null
let currentStageId = ''
let suppressHistory = false
let history: string[] = []
let historyIndex = -1
let historyTimer: ReturnType<typeof setTimeout> | null = null
let resizeObserver: ResizeObserver | null = null
let resizeTimer: ReturnType<typeof setTimeout> | null = null
let isLoaded = false

/** 可打印区域的位置与尺寸样式。 */
const printAreaStyle = computed(() => ({
  left: `${printLeft.value}px`,
  top: `${printTop.value}px`,
  width: `${printWidth.value}px`,
  height: `${printHeight.value}px`,
}))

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
 * 为画布对象补充设计元数据。
 */
function markObject(object: FabricObject, kind: DesignObjectKind, name: string): StudioObject {
  const typed = object as unknown as StudioObject
  typed.layerId = `layer_${Math.random().toString(36).slice(2, 9)}`
  typed.layerKind = kind
  typed.displayName = name
  typed.locked = false
  return typed
}

/**
 * 获取当前画布的可印刷区域。
 */
function currentPrintArea(): { left: number; top: number; width: number; height: number } {
  return {
    left: printLeft.value,
    top: printTop.value,
    width: printWidth.value,
    height: printHeight.value,
  }
}

/**
 * 重新读取画布对象并刷新图层列表。
 */
function refreshLayers(): void {
  if (!canvas) return
  layers.value = [...canvas.getObjects()].reverse().map((object) => {
    const typed = object as unknown as StudioObject
    return {
      id: typed.layerId,
      kind: typed.layerKind,
      name: typed.displayName,
      visible: object.visible !== false,
      locked: Boolean(typed.locked),
    }
  })
  emit('layers', layers.value)
}

/**
 * 导出选中对象的状态快照。
 */
function selectionSnapshot(object: FabricObject): StudioSelection {
  const typed = object as unknown as StudioObject
  const text = object.type === 'textbox' || object.type === 'text' ? (object as Textbox) : null
  const isClipart = typed.layerKind === DesignObjectKind.Clipart
  const fill = isClipart
    ? typed.clipFill
    : typeof (object as { fill?: unknown }).fill === 'string'
      ? ((object as { fill?: string }).fill as string)
      : undefined

  return {
    id: typed.layerId,
    kind: typed.layerKind,
    name: typed.displayName,
    text: text?.text,
    fontFamily: text?.fontFamily,
    fontSize: text?.fontSize,
    fill,
    textAlign: text?.textAlign,
    charSpacing: text?.charSpacing,
    lineHeight: text?.lineHeight,
    opacity: object.opacity ?? 1,
    rotation: Math.round(object.angle ?? 0),
    locked: Boolean(typed.locked),
    visible: object.visible !== false,
    width: Math.round(object.getScaledWidth()),
    height: Math.round(object.getScaledHeight()),
    isImage: object.type === 'image',
    brightness: typed.fxBrightness ?? 0,
    saturation: typed.fxSaturation ?? 0,
    contrast: typed.fxContrast ?? 0,
    mask: typed.maskKind ?? 'none',
    pixelWidth: object.type === 'image' ? Math.round((object as FabricImage).width) : undefined,
    pixelHeight: object.type === 'image' ? Math.round((object as FabricImage).height) : undefined,
    isPathText: object.type === 'text' && Boolean((object as unknown as { path?: unknown }).path),
    pathEffect: typed.pathEffect,
    pathStrength: typed.pathStrength,
    ppi:
      object.type === 'image'
        ? Math.round((object as FabricImage).width / ((props.stage.printWidthCm ?? 30) / 2.54))
        : undefined,
  }
}

/**
 * 同步选中对象与本地状态。
 */
function syncSelection(): void {
  if (!canvas) return
  const active = canvas.getActiveObject()
  if (!active) {
    selectedId.value = null
    emit('selection', null)
    emit('grouping', { count: 0, canGroup: false, canUngroup: false, isGroup: false })
    return
  }

  if (active.type === 'activeselection') {
    const count = (active as ActiveSelection).getObjects().length
    selectedId.value = null
    emit('selection', null)
    emit('grouping', { count, canGroup: count > 1, canUngroup: false, isGroup: false })
    return
  }

  const typed = active as unknown as StudioObject
  selectedId.value = typed.layerId
  emit('grouping', {
    count: 1,
    canGroup: false,
    canUngroup: active.type === 'group',
    isGroup: active.type === 'group',
  })
  emit('selection', selectionSnapshot(active))
}

/**
 * 选中画布上的所有对象。
 */
function selectAll(): void {
  if (!canvas) return
  const objects = canvas
    .getObjects()
    .filter((object) => object.visible !== false && object.selectable !== false)
  if (!objects.length) return
  canvas.discardActiveObject()
  const selection = new ActiveSelection(objects, { canvas })
  canvas.setActiveObject(selection)
  canvas.requestRenderAll()
  syncSelection()
}

/**
 * 把选中的多个对象组合为一组。
 */
function groupSelected(): void {
  if (!canvas) return
  const active = canvas.getActiveObject()
  if (!active || active.type !== 'activeselection') return
  const objects = (active as ActiveSelection).getObjects()
  if (objects.length < 2) return

  suppressHistory = true
  try {
    canvas.discardActiveObject()
    const group = new Group(objects, { interactive: false })
    canvas.remove(...objects)
    const marked = markObject(group, DesignObjectKind.Group, t('studio.groupName'))
    canvas.add(marked)
    canvas.setActiveObject(marked)
    marked.setCoords()
  } finally {
    suppressHistory = false
  }
  canvas.requestRenderAll()
  refreshLayers()
  syncSelection()
  commitHistory()
  emit('dirty')
}

/**
 * 取消选中对象的组合。
 */
function ungroupSelected(): void {
  if (!canvas) return
  const active = canvas.getActiveObject()
  if (!active || active.type !== 'group') return
  const group = active as Group
  const children = group.removeAll()

  suppressHistory = true
  try {
    canvas.remove(group)
    for (const child of children) {
      child.set({ selectable: true, evented: true })
      canvas.add(child)
    }
    const next = new ActiveSelection(children, { canvas })
    canvas.setActiveObject(next)
  } finally {
    suppressHistory = false
  }
  canvas.requestRenderAll()
  refreshLayers()
  syncSelection()
  commitHistory()
  emit('dirty')
}

/**
 * 导出当前画布的序列化快照。
 */
function snapshot(): { json: string; width: number; height: number } | null {
  if (!canvas) return null
  return {
    json: JSON.stringify(canvas.toObject(CUSTOM_PROPS)),
    width: canvas.getWidth(),
    height: canvas.getHeight(),
  }
}

/**
 * 把当前画布状态记入历史记录。
 */
function commitHistory(): void {
  if (!canvas || suppressHistory) return
  if (historyTimer) clearTimeout(historyTimer)
  historyTimer = setTimeout(() => {
    const state = snapshot()
    if (!state) return
    if (history[historyIndex] === state.json) return
    history = history.slice(0, historyIndex + 1)
    history.push(state.json)
    if (history.length > 40) history.shift()
    historyIndex = history.length - 1
    canUndo.value = historyIndex > 0
    canRedo.value = false
    emit('history', { canUndo: canUndo.value, canRedo: canRedo.value })
    emit('dirty')
  }, 180)
}

/**
 * 从快照恢复画布内容。
 */
async function restoreSnapshot(json: string): Promise<void> {
  if (!canvas) return
  suppressHistory = true
  try {
    await canvas.loadFromJSON(JSON.parse(json))
    canvas.requestRenderAll()
    refreshLayers()
    syncSelection()
  } finally {
    suppressHistory = false
  }
}

/**
 * 把当前状态设为历史记录的基线。
 */
function pushHistoryBaseline(): void {
  const state = snapshot()
  if (!state) return
  history = [state.json]
  historyIndex = 0
  canUndo.value = false
  canRedo.value = false
  emit('history', { canUndo: false, canRedo: false })
}

/**
 * 调整画布的宽高。
 */
async function setCanvasSize(width: number, height: number): Promise<void> {
  if (!canvas) return
  const previousWidth = canvas.getWidth()
  const factor = previousWidth > 0 ? width / previousWidth : 1

  if (previousWidth > 0 && Math.abs(factor - 1) > 0.002) {
    for (const object of canvas.getObjects()) {
      const typed = object as unknown as StudioObject
      if (!typed.layerId) continue
      object.set({
        left: (object.left ?? 0) * factor,
        top: (object.top ?? 0) * factor,
      })
      if (object.type === 'textbox') {
        const textbox = object as unknown as Textbox
        textbox.set({
          width: textbox.width * factor,
          fontSize: (textbox.fontSize ?? 16) * factor,
        })
      } else {
        object.set({
          scaleX: (object.scaleX ?? 1) * factor,
          scaleY: (object.scaleY ?? 1) * factor,
        })
      }
      object.setCoords()
    }
  }

  stageWidth.value = width
  stageHeight.value = height
  canvas.setDimensions({ width, height })
  updatePrintArea()
  canvas.calcOffset()
  canvas.requestRenderAll()
}

/**
 * 重新计算并绘制可印刷区域。
 */
function updatePrintArea(): void {
  const area = props.stage.printArea
  printLeft.value = area.x * stageWidth.value
  printTop.value = area.y * stageHeight.value
  printWidth.value = area.width * stageWidth.value
  printHeight.value = area.height * stageHeight.value
}

/**
 * 调整画布尺寸以适配显示区域。
 */
async function fitCanvas(): Promise<void> {
  if (!shell.value || !canvas || !imageElement) return
  const availableWidth = Math.max(280, shell.value.clientWidth - 48)
  const availableHeight = Math.max(280, shell.value.clientHeight - 48)
  const aspect = imageElement.naturalHeight / imageElement.naturalWidth
  let width = Math.min(availableWidth, availableHeight / aspect, 760)
  let height = width * aspect

  if (height > availableHeight) {
    height = availableHeight
    width = height / aspect
  }

  await setCanvasSize(Math.round(width), Math.round(height))
  pushHistoryBaseline()
}

/**
 * 载入指定画布页面的内容。
 */
async function loadStage(stage: ProductStage, state: DesignStageSnapshot | null): Promise<void> {
  if (!canvas) return
  setDrawingMode(false)
  isLoaded = false
  currentStageId = stage.id
  suppressHistory = true
  try {
    imageElement = await loadHtmlImage(stage.imageUrl)
    await nextTick()
    const area = stage.printArea
    const availableWidth = Math.max(280, (shell.value?.clientWidth ?? 480) - 48)
    const availableHeight = Math.max(280, (shell.value?.clientHeight ?? 560) - 48)
    const aspect = imageElement.naturalHeight / imageElement.naturalWidth
    let width = Math.min(availableWidth, availableHeight / aspect, 760)
    let height = width * aspect
    if (height > availableHeight) {
      height = availableHeight
      width = height / aspect
    }

    stageWidth.value = Math.round(width)
    stageHeight.value = Math.round(height)
    canvas.setDimensions({ width: stageWidth.value, height: stageHeight.value })
    printLeft.value = area.x * stageWidth.value
    printTop.value = area.y * stageHeight.value
    printWidth.value = area.width * stageWidth.value
    printHeight.value = area.height * stageHeight.value
    canvas.calcOffset()

    if (state?.canvas) {
      await canvas.loadFromJSON(state.canvas)
      canvas.setDimensions({ width: stageWidth.value, height: stageHeight.value })
      if (state.canvasWidth && Math.abs(state.canvasWidth - stageWidth.value) > 1) {
        const factor = stageWidth.value / state.canvasWidth
        for (const object of canvas.getObjects()) {
          const typed = object as unknown as StudioObject
          if (!typed.layerId) continue
          object.set({
            left: (object.left ?? 0) * factor,
            top: (object.top ?? 0) * factor,
          })
          if (object.type === 'textbox') {
            const textbox = object as unknown as Textbox
            textbox.set({
              width: textbox.width * factor,
              fontSize: (textbox.fontSize ?? 16) * factor,
            })
          } else {
            object.set({
              scaleX: (object.scaleX ?? 1) * factor,
              scaleY: (object.scaleY ?? 1) * factor,
            })
          }
          object.setCoords()
        }
      }
    } else {
      canvas.clear()
      canvas.backgroundColor = 'transparent'
    }

    const fonts = new Set<string>()
    for (const object of canvas.getObjects()) {
      if (object.type === 'textbox' || object.type === 'text') {
        const family = (object as Textbox).fontFamily
        if (family) fonts.add(family)
      }
    }
    await Promise.all(
      [...fonts].map((family) => document.fonts.load(`16px "${family}"`).catch(() => undefined)),
    )
    await document.fonts.ready.catch(() => undefined)
    const textboxes = canvas
      .getObjects()
      .filter((object): object is Textbox => object.type === 'textbox')
    await Promise.all(
      textboxes.map((textbox) =>
        document.fonts
          .load(
            `${textbox.fontSize ?? 16}px "${textbox.fontFamily ?? 'Manrope Variable'}"`,
            textbox.text,
          )
          .catch(() => undefined),
      ),
    )
    await new Promise((resolve) => requestAnimationFrame(resolve))
    for (const textbox of textboxes) {
      textbox.initDimensions()
      textbox.setCoords()
    }
    canvas.requestRenderAll()
    refreshLayers()
    syncSelection()
  } finally {
    suppressHistory = false
    isLoaded = true
  }

  pushHistoryBaseline()
  emit('ready', stage.id)
}

/**
 * 检查当前状态是否允许编辑。
 */
function ensureEditingGuard(): boolean {
  const element = document.activeElement
  return Boolean(
    element &&
    (element.tagName === 'INPUT' ||
      element.tagName === 'TEXTAREA' ||
      (element as HTMLElement).isContentEditable),
  )
}

/**
 * 限制对象不要越出可印刷区域。
 */
function clampToPrintArea(object: FabricObject): void {
  const area = currentPrintArea()
  const bounds = object.getBoundingRect()
  let deltaX = 0
  let deltaY = 0
  if (bounds.left < area.left) deltaX = area.left - bounds.left
  if (bounds.top < area.top) deltaY = area.top - bounds.top
  if (bounds.left + bounds.width > area.left + area.width) {
    deltaX = area.left + area.width - (bounds.left + bounds.width)
  }
  if (bounds.top + bounds.height > area.top + area.height) {
    deltaY = area.top + area.height - (bounds.top + bounds.height)
  }
  if (deltaX !== 0 || deltaY !== 0) {
    object.set({
      left: (object.left ?? 0) + deltaX,
      top: (object.top ?? 0) + deltaY,
    })
    object.setCoords()
  }
}

/**
 * 把对象吸附到网格。
 */
function snapObject(object: FabricObject): void {
  if (!canvas) return
  const area = currentPrintArea()
  const threshold = 6
  const bounds = object.getBoundingRect()
  const objectCenterX = bounds.left + bounds.width / 2
  const objectCenterY = bounds.top + bounds.height / 2
  const areaCenterX = area.left + area.width / 2
  const areaCenterY = area.top + area.height / 2
  let deltaX = 0
  let deltaY = 0

  if (Math.abs(objectCenterX - areaCenterX) < threshold) deltaX = areaCenterX - objectCenterX
  if (Math.abs(objectCenterY - areaCenterY) < threshold) deltaY = areaCenterY - objectCenterY
  if (Math.abs(bounds.left - area.left) < threshold) deltaX = area.left - bounds.left
  if (Math.abs(bounds.top - area.top) < threshold) deltaY = area.top - bounds.top
  if (Math.abs(bounds.left + bounds.width - (area.left + area.width)) < threshold) {
    deltaX = area.left + area.width - (bounds.left + bounds.width)
  }
  if (Math.abs(bounds.top + bounds.height - (area.top + area.height)) < threshold) {
    deltaY = area.top + area.height - (bounds.top + bounds.height)
  }

  if (deltaX !== 0 || deltaY !== 0) {
    object.set({
      left: (object.left ?? 0) + deltaX,
      top: (object.top ?? 0) + deltaY,
    })
    object.setCoords()
  }
}

/**
 * 把设计对象加入画布并记录图层信息。
 */
function addToCanvas(object: StudioObject): void {
  if (!canvas) return
  canvas.add(object)
  canvas.setActiveObject(object)
  canvas.requestRenderAll()
  refreshLayers()
  syncSelection()
  commitHistory()
}

/**
 * 创建具有指定样式的文字对象。
 */
function makeText(
  text: string,
  options: {
    fontFamily: string
    fontSize: number
    fill: string
    width: number
    top: number
    align?: 'left' | 'center' | 'right'
    charSpacing?: number
    angle?: number
  },
): StudioObject {
  const area = currentPrintArea()
  const textbox = new Textbox(text, {
    left: area.left + area.width / 2,
    top: area.top + options.top,
    width: options.width,
    originX: 'center',
    originY: 'top',
    fontFamily: options.fontFamily,
    fontSize: options.fontSize,
    fill: options.fill,
    textAlign: options.align ?? 'center',
    charSpacing: options.charSpacing ?? 0,
    lineHeight: 1.05,
    angle: options.angle ?? 0,
  })
  return markObject(textbox, DesignObjectKind.Text, text.slice(0, 28) || t('studio.kindText'))
}

/**
 * 生成文字路径所需的 SVG 路径数据。
 */
function buildTextPathData(
  effect: TextEffect,
  width: number,
  height: number,
  strength = 1,
): string {
  if (effect === TextEffect.Curved) {
    return `M 0 0 Q ${width / 2} ${-height * 2.2 * strength} ${width} 0`
  }
  if (effect === TextEffect.Bridge) {
    return `M 0 ${height * 0.25} C ${width * 0.3} ${-height * strength}, ${width * 0.7} ${height * (1 + strength * 0.6)}, ${width} ${height * 0.15}`
  }
  return `M 0 ${height * strength} L ${width} 0`
}

/**
 * 创建沿路径排列的文字对象。
 */
function makePathText(
  text: string,
  effect: TextEffect,
  options: {
    fontFamily: string
    fontSize: number
    fill: string
  },
): StudioObject {
  const area = currentPrintArea()
  const width = area.width * 0.72
  const height = area.height * 0.2
  const pathData = buildTextPathData(effect, width, height, 1)
  const path = new Path(pathData, {
    fill: '',
    stroke: '',
    strokeWidth: 0,
    visible: false,
    selectable: false,
    evented: false,
  })
  const object = new FabricText(text, {
    left: area.left + (area.width - width) / 2,
    top: area.top + area.height * 0.26,
    fontFamily: options.fontFamily,
    fontSize: Math.min(options.fontSize, area.height * 0.1),
    fill: options.fill,
    textAlign: 'center',
    charSpacing: 60,
    path,
    pathSide: 'left',
    pathAlign: 'center',
    pathStartOffset: 0,
  })
  const bounds = object.getBoundingRect()
  object.set({
    left: (object.left ?? 0) + (area.left + area.width / 2 - (bounds.left + bounds.width / 2)),
    top: (object.top ?? 0) + (area.top + area.height * 0.28 - (bounds.top + bounds.height / 2)),
  })
  object.setCoords()
  const marked = markObject(
    object,
    DesignObjectKind.Text,
    text.slice(0, 28) || t('studio.kindText'),
  )
  marked.pathEffect = effect
  marked.pathStrength = 1
  return marked
}

/**
 * 向画布添加预设样式的文字。
 */
function addText(
  preset: 'heading' | 'subheading' | 'body' | 'script',
  effect: TextEffect = TextEffect.None,
): void {
  if (!canvas) return
  const area = currentPrintArea()
  const presets = {
    heading: {
      text: 'YOUR TEXT',
      fontFamily: 'Anton',
      fontSize: area.height * 0.14,
      fill: '#191713',
      width: area.width * 0.9,
      top: area.height * 0.08,
      charSpacing: 20,
    },
    subheading: {
      text: 'MAKE IT YOURS',
      fontFamily: 'Bebas Neue',
      fontSize: area.height * 0.09,
      fill: '#191713',
      width: area.width * 0.85,
      top: area.height * 0.28,
      charSpacing: 120,
    },
    body: {
      text: 'Add your story here',
      fontFamily: 'Manrope Variable',
      fontSize: area.height * 0.05,
      fill: '#191713',
      width: area.width * 0.7,
      top: area.height * 0.44,
      charSpacing: 0,
    },
    script: {
      text: 'good things',
      fontFamily: 'Caveat',
      fontSize: area.height * 0.16,
      fill: '#ff4d00',
      width: area.width * 0.8,
      top: area.height * 0.16,
      charSpacing: 0,
    },
  } as const
  const config = presets[preset]
  if (effect !== TextEffect.None) {
    try {
      addToCanvas(makePathText(config.text, effect, config))
    } catch {
      toast.error(t('studio.textEffectFailed'))
    }
    return
  }
  const object = makeText(config.text, config)
  addToCanvas(object)
}

/**
 * 校验图片尺寸是否满足印刷要求。
 */
function validateImageSize(image: FabricImage): boolean {
  if (image.width < 240 || image.height < 240) {
    toast.error(t('studio.imageTooSmall'))
    return false
  }
  return true
}

/**
 * 在画布上生成二维码。
 */
async function addQrCode(text: string): Promise<void> {
  const value = text.trim()
  if (!canvas || !value) return
  try {
    const dataUrl = await QRCode.toDataURL(value, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 1024,
      color: { dark: '#191713', light: '#fffdf8' },
    })
    const image = await FabricImage.fromURL(dataUrl)
    const area = currentPrintArea()
    const size = Math.min(area.width, area.height) * 0.36
    image.set({
      left: area.left + area.width / 2,
      top: area.top + area.height / 2,
      originX: 'center',
      originY: 'center',
      scaleX: size / (image.width || 1),
      scaleY: size / (image.height || 1),
    })
    const object = markObject(image, DesignObjectKind.Image, t('studio.qrCode'))
    addToCanvas(object)
  } catch {
    toast.error(t('studio.qrCodeFailed'))
  }
}

/**
 * 按图片地址向画布添加图片。
 */
async function addImage(src: string, name = ''): Promise<void> {
  const label = name || t('studio.artworkName')
  if (!canvas) return
  try {
    const image = await FabricImage.fromURL(src)
    const area = currentPrintArea()
    const maxWidth = area.width * 0.72
    const maxHeight = area.height * 0.72
    const scale = Math.min(maxWidth / (image.width || 1), maxHeight / (image.height || 1), 1)
    image.set({
      left: area.left + area.width / 2,
      top: area.top + area.height / 2,
      originX: 'center',
      originY: 'center',
      scaleX: scale,
      scaleY: scale,
    })
    if (!validateImageSize(image)) return
    const object = markObject(image, DesignObjectKind.Image, label)
    addToCanvas(object)
  } catch {
    toast.error(t('studio.imageFailed'))
  }
}

/**
 * 创建贴纸图形对象。
 */
function createClipart(
  clipart: Clipart,
  fill: string,
  centerX: number,
  centerY: number,
  size: number,
): StudioObject {
  const paths = clipart.paths.map(
    (path) =>
      new Path(path.d, {
        fill,
        fillRule: path.fillRule ?? 'nonzero',
        strokeWidth: 0,
      }),
  )
  const group = new Group(paths, {
    left: centerX,
    top: centerY,
    originX: 'center',
    originY: 'center',
  })
  const scale = size / Math.max(clipart.viewBox.width, clipart.viewBox.height)
  group.set({ scaleX: scale, scaleY: scale })
  group.setCoords()
  const object = markObject(group, DesignObjectKind.Clipart, clipart.name)
  object.clipFill = fill
  return object
}

/**
 * 向画布添加贴纸图形。
 */
function addClipart(clipart: Clipart, fill = '#191713'): void {
  if (!canvas) return
  const area = currentPrintArea()
  const size = Math.min(area.width, area.height) * 0.34
  const object = createClipart(
    clipart,
    fill,
    area.left + area.width / 2,
    area.top + area.height / 2,
    size,
  )
  addToCanvas(object)
}

/**
 * 创建形状对象。
 */
function createShape(
  kind: ShapeKind,
  fill: string,
  centerX: number,
  centerY: number,
  width: number,
  height: number,
  opacity = 1,
): StudioObject {
  let object: FabricObject
  switch (kind) {
    case 'circle':
      object = new Circle({
        left: centerX,
        top: centerY,
        originX: 'center',
        originY: 'center',
        radius: Math.min(width, height) / 2,
        fill,
        opacity,
      })
      break
    case 'triangle':
      object = new Triangle({
        left: centerX,
        top: centerY,
        originX: 'center',
        originY: 'center',
        width,
        height,
        fill,
        opacity,
      })
      break
    case 'star': {
      const outer = Math.min(width, height) / 2
      const inner = outer * 0.42
      const points = Array.from({ length: 10 }, (_, index) => {
        const radius = index % 2 === 0 ? outer : inner
        const angle = (Math.PI / 5) * index - Math.PI / 2
        return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius }
      })
      object = new Polygon(points, {
        left: centerX,
        top: centerY,
        originX: 'center',
        originY: 'center',
        fill,
        opacity,
      })
      break
    }
    case 'line':
      object = new Rect({
        left: centerX,
        top: centerY,
        originX: 'center',
        originY: 'center',
        width,
        height: Math.max(2, height),
        fill,
        opacity,
      })
      break
    case 'hexagon': {
      const radiusX = width / 2
      const radiusY = height / 2
      const points = Array.from({ length: 6 }, (_, index) => {
        const angle = (Math.PI / 3) * index - Math.PI / 2
        return { x: Math.cos(angle) * radiusX, y: Math.sin(angle) * radiusY }
      })
      object = new Polygon(points, {
        left: centerX,
        top: centerY,
        originX: 'center',
        originY: 'center',
        fill,
        opacity,
      })
      break
    }
    case 'diamond': {
      object = new Polygon(
        [
          { x: 0, y: -height / 2 },
          { x: width / 2, y: 0 },
          { x: 0, y: height / 2 },
          { x: -width / 2, y: 0 },
        ],
        {
          left: centerX,
          top: centerY,
          originX: 'center',
          originY: 'center',
          fill,
          opacity,
        },
      )
      break
    }
    case 'heart':
    case 'arrow':
    case 'bubble': {
      const pathData =
        kind === 'heart'
          ? 'M 50 90 C 18 65 4 44 4 27 C 4 12 20 3 34 12 C 41 17 47 24 50 31 C 53 24 59 17 66 12 C 80 3 96 12 96 27 C 96 44 82 65 50 90 Z'
          : kind === 'arrow'
            ? 'M 4 36 L 62 36 L 62 16 L 96 50 L 62 84 L 62 64 L 4 64 Z'
            : 'M 12 10 H 88 Q 96 10 96 19 V 65 Q 96 74 88 74 H 45 L 24 92 L 27 74 H 12 Q 4 74 4 65 V 19 Q 4 10 12 10 Z'
      const path = new Path(pathData, {
        left: centerX,
        top: centerY,
        originX: 'center',
        originY: 'center',
        fill,
        opacity,
      })
      path.set({
        scaleX: width / (path.width || 100),
        scaleY: height / (path.height || 100),
      })
      object = path
      break
    }
    default:
      object = new Rect({
        left: centerX,
        top: centerY,
        originX: 'center',
        originY: 'center',
        width,
        height,
        fill,
        opacity,
        rx: 4,
        ry: 4,
      })
  }
  return markObject(object, DesignObjectKind.Shape, t(shapeNameKeys[kind] ?? 'studio.kindShape'))
}

/**
 * 向画布添加指定形状。
 */
function addShape(kind: ShapeKind, fill = '#191713'): void {
  if (!canvas) return
  const area = currentPrintArea()
  const width = area.width * 0.38
  const height = kind === 'line' ? 4 : area.height * 0.22
  const object = createShape(
    kind,
    fill,
    area.left + area.width / 2,
    area.top + area.height / 2,
    width,
    height,
  )
  addToCanvas(object)
}

/**
 * 将设计模板应用到当前画布。
 */
async function applyTemplate(
  template: DesignTemplate,
  cliparts: Clipart[],
  mode: 'append' | 'replace' = 'append',
): Promise<void> {
  if (!canvas) return
  const area = currentPrintArea()
  suppressHistory = true
  try {
    if (mode === 'replace') {
      canvas.discardActiveObject()
      for (const object of [...canvas.getObjects()]) canvas.remove(object)
    }
    for (const layer of template.shapeLayers) {
      const object = createShape(
        layer.kind,
        layer.fill,
        area.left + layer.x * area.width,
        area.top + layer.y * area.height + (layer.height * area.height) / 2,
        layer.width * area.width,
        layer.height * area.height,
        layer.opacity ?? 1,
      )
      object.set({ angle: layer.rotation ?? 0 })
      canvas.add(object)
    }

    for (const layer of template.clipartLayers ?? []) {
      const source = cliparts.find((clipart) => clipart.id === layer.clipartId)
      if (!source) continue
      const size = Math.min(area.width, area.height) * layer.scale
      const object = createClipart(
        source,
        layer.fill,
        area.left + layer.x * area.width,
        area.top + layer.y * area.height,
        size,
      )
      canvas.add(object)
    }

    for (const layer of template.textLayers) {
      const object = makeText(layer.text, {
        fontFamily: layer.fontFamily,
        fontSize: layer.fontSize * area.height,
        fill: layer.fill,
        width: layer.width * area.width,
        top: layer.y * area.height,
        align: layer.align,
        charSpacing: layer.letterSpacing ?? 0,
        angle: layer.rotation ?? 0,
      })
      canvas.add(object)
    }

    canvas.requestRenderAll()
    refreshLayers()
    const objects = canvas.getObjects()
    const last = objects[objects.length - 1]
    if (last) canvas.setActiveObject(last)
    syncSelection()
  } finally {
    suppressHistory = false
  }
  commitHistory()
  emit('dirty')
}

/**
 * 撤销上一步画布操作。
 */
async function undo(): Promise<void> {
  if (!canvas || historyIndex <= 0) return
  historyIndex -= 1
  const target = history[historyIndex]
  if (!target) return
  await restoreSnapshot(target)
  canUndo.value = historyIndex > 0
  canRedo.value = historyIndex < history.length - 1
  emit('history', { canUndo: canUndo.value, canRedo: canRedo.value })
}

/**
 * 重做上一步画布操作。
 */
async function redo(): Promise<void> {
  if (!canvas || historyIndex >= history.length - 1) return
  historyIndex += 1
  const target = history[historyIndex]
  if (!target) return
  await restoreSnapshot(target)
  canUndo.value = historyIndex > 0
  canRedo.value = historyIndex < history.length - 1
  emit('history', { canUndo: canUndo.value, canRedo: canRedo.value })
}

/**
 * 删除画布上选中的对象。
 */
function deleteSelected(): void {
  if (!canvas) return
  const active = canvas.getActiveObject()
  if (!active) return
  canvas.remove(active)
  canvas.discardActiveObject()
  canvas.requestRenderAll()
  refreshLayers()
  syncSelection()
  commitHistory()
  emit('dirty')
}

/**
 * 复制画布上选中的对象。
 */
async function duplicateSelected(): Promise<void> {
  if (!canvas) return
  const active = canvas.getActiveObject()
  if (!active) return
  const clone = await active.clone()
  const typed = clone as unknown as StudioObject
  typed.layerId = `layer_${Math.random().toString(36).slice(2, 9)}`
  typed.locked = false
  clone.set({
    left: (active.left ?? 0) + 24,
    top: (active.top ?? 0) + 24,
    evented: true,
    selectable: true,
  })
  clone.setCoords()
  canvas.add(clone)
  canvas.setActiveObject(clone)
  canvas.requestRenderAll()
  refreshLayers()
  syncSelection()
  commitHistory()
  emit('dirty')
}

/**
 * 按标识符查找画布对象。
 */
function findObject(id: string): StudioObject | null {
  if (!canvas) return null
  return (
    (canvas.getObjects().find((object) => (object as unknown as StudioObject).layerId === id) as
      StudioObject | undefined) ?? null
  )
}

/**
 * 按标识符选中图层。
 */
function selectLayer(id: string): void {
  if (!canvas) return
  const object = findObject(id)
  if (!object || object.visible === false) return
  canvas.setActiveObject(object)
  canvas.requestRenderAll()
  syncSelection()
}

/**
 * 切换图层的显示状态。
 */
function toggleVisibility(id: string): void {
  if (!canvas) return
  const object = findObject(id)
  if (!object) return
  object.set({ visible: object.visible === false, selectable: object.visible === false })
  if (object.visible === false) {
    canvas.discardActiveObject()
    syncSelection()
  }
  canvas.requestRenderAll()
  refreshLayers()
  commitHistory()
  emit('dirty')
}

/**
 * 切换图层的锁定状态。
 */
function toggleLock(id: string): void {
  if (!canvas) return
  const object = findObject(id)
  if (!object) return
  const next = !object.locked
  object.locked = next
  object.set({
    selectable: !next,
    evented: !next,
    lockMovementX: next,
    lockMovementY: next,
    lockScalingX: next,
    lockScalingY: next,
    lockRotation: next,
    hoverCursor: next ? 'default' : 'move',
  })
  if (next && canvas.getActiveObject() === object) {
    canvas.discardActiveObject()
    syncSelection()
  }
  canvas.requestRenderAll()
  refreshLayers()
  commitHistory()
  emit('dirty')
}

/**
 * 修改指定图层的名称。
 */
function renameLayer(id: string, name: string): void {
  if (!canvas) return
  const object = findObject(id)
  const next = name.trim()
  if (!object || !next) return
  object.displayName = next
  refreshLayers()
  syncSelection()
  commitHistory()
  emit('dirty')
}

/**
 * 调整图层在列表中的顺序。
 */
function moveLayer(id: string, direction: 'up' | 'down'): void {
  if (!canvas) return
  const object = findObject(id)
  if (!object) return
  if (direction === 'up') canvas.bringObjectForward(object)
  else canvas.sendObjectBackwards(object)
  canvas.requestRenderAll()
  refreshLayers()
  commitHistory()
  emit('dirty')
}

/**
 * 把属性修改应用到选中对象。
 */
async function updateSelected(patch: Partial<StudioSelection>): Promise<void> {
  if (!canvas) return
  const object = canvas.getActiveObject() as unknown as StudioObject | null
  if (!object) return

  if (patch.opacity !== undefined)
    object.set({ opacity: Math.min(1, Math.max(0.05, patch.opacity)) })
  if (patch.rotation !== undefined) object.set({ angle: patch.rotation })
  if (patch.fill !== undefined) {
    if (object.layerKind === DesignObjectKind.Clipart && object.type === 'group') {
      object.clipFill = patch.fill
      for (const child of (object as unknown as Group).getObjects()) {
        ;(child as unknown as { fill?: string }).fill = patch.fill
        child.dirty = true
      }
    } else if (object.type !== 'image') {
      ;(object as unknown as { fill?: string }).fill = patch.fill
      object.dirty = true
    }
  }

  if (object.type === 'image') {
    const changed =
      patch.brightness !== undefined ||
      patch.saturation !== undefined ||
      patch.contrast !== undefined
    if (changed) {
      object.fxBrightness = patch.brightness ?? object.fxBrightness ?? 0
      object.fxSaturation = patch.saturation ?? object.fxSaturation ?? 0
      object.fxContrast = patch.contrast ?? object.fxContrast ?? 0
      applyImageFilters(object)
    }
  }

  if (object.type === 'textbox' || object.type === 'text') {
    const textbox = object as unknown as Textbox
    if (patch.text !== undefined) textbox.set({ text: patch.text })
    if (patch.fontFamily !== undefined) {
      await document.fonts
        .load(`${textbox.fontSize ?? 16}px "${patch.fontFamily}"`)
        .catch(() => undefined)
      textbox.set({ fontFamily: patch.fontFamily })
      object.displayName =
        patch.text?.slice(0, 28) || textbox.text.slice(0, 28) || t('studio.kindText')
    }
    if (patch.fontSize !== undefined) textbox.set({ fontSize: Math.max(6, patch.fontSize) })
    if (patch.textAlign !== undefined) {
      textbox.set({ textAlign: patch.textAlign as 'left' | 'center' | 'right' })
    }
    if (patch.charSpacing !== undefined) textbox.set({ charSpacing: patch.charSpacing })
    if (patch.lineHeight !== undefined) textbox.set({ lineHeight: patch.lineHeight })
    if (patch.text !== undefined) {
      object.displayName = patch.text.slice(0, 28) || t('studio.kindText')
    }
  }

  if (
    object.type === 'text' &&
    (object as unknown as { path?: unknown }).path &&
    (patch.pathStrength !== undefined || patch.pathEffect !== undefined)
  ) {
    const textbox = object as unknown as Textbox
    const currentPath = (object as unknown as { path?: Path }).path
    const width = currentPath?.width || textbox.width
    const height = currentPrintArea().height * 0.2
    const effect = patch.pathEffect ?? object.pathEffect ?? TextEffect.Curved
    object.pathStrength = patch.pathStrength ?? object.pathStrength ?? 1
    object.pathEffect = effect
    const path = new Path(buildTextPathData(effect, width, height, object.pathStrength), {
      fill: '',
      stroke: '',
      strokeWidth: 0,
      visible: false,
      selectable: false,
      evented: false,
    })
    textbox.set({ path })
  }

  object.setCoords()
  canvas.requestRenderAll()
  refreshLayers()
  syncSelection()
  commitHistory()
  emit('dirty')
}

/**
 * 将滤镜参数应用到图片对象。
 */
function applyImageFilters(object: StudioObject): void {
  const image = object as unknown as FabricImage
  const activeFilters: filters.BaseFilter<string>[] = []
  const brightness = (object.fxBrightness ?? 0) / 100
  const saturation = (object.fxSaturation ?? 0) / 100
  const contrast = (object.fxContrast ?? 0) / 100
  if (brightness !== 0) activeFilters.push(new filters.Brightness({ brightness }))
  if (saturation !== 0) activeFilters.push(new filters.Saturation({ saturation }))
  if (contrast !== 0) activeFilters.push(new filters.Contrast({ contrast }))
  image.filters = activeFilters
  image.applyFilters()
  image.dirty = true
}

/**
 * 替换选中图片对象的图片资源。
 */
async function replaceSelectedImage(src: string, name = ''): Promise<void> {
  const label = name || t('studio.artworkName')
  if (!canvas) return
  const object = canvas.getActiveObject() as unknown as StudioObject | null
  if (!object || object.type !== 'image') return
  const image = object as unknown as FabricImage
  const previousWidth = image.getScaledWidth()
  const previousHeight = image.getScaledHeight()
  try {
    const element = await loadHtmlImage(src)
    if (element.naturalWidth < 240 || element.naturalHeight < 240) {
      toast.error(t('studio.imageTooSmall'))
      return
    }
    image.setElement(element)
    image.set({
      cropX: 0,
      cropY: 0,
      width: element.naturalWidth,
      height: element.naturalHeight,
    })
    const scale = Math.min(
      previousWidth / (element.naturalWidth || 1),
      previousHeight / (element.naturalHeight || 1),
    )
    image.set({ scaleX: scale, scaleY: scale })
    object.displayName = label
    object.maskKind = 'none'
    object.maskOriginalSrc = undefined
    object.maskCrop = undefined
    image.set('clipPath', undefined)
    applyImageFilters(object)
    object.setCoords()
    canvas.requestRenderAll()
    refreshLayers()
    syncSelection()
    commitHistory()
    emit('dirty')
  } catch {
    toast.error(t('studio.imageFailed'))
  }
}

/**
 * 为选中图片应用蒙版效果。
 */
async function applyImageMask(mask: ImageMask): Promise<void> {
  if (!canvas) return
  const object = canvas.getActiveObject() as unknown as StudioObject | null
  if (!object || object.type !== 'image') return
  const image = object as unknown as FabricImage
  const previousWidth = image.getScaledWidth()
  const previousHeight = image.getScaledHeight()
  const currentCrop = {
    x: image.cropX ?? 0,
    y: image.cropY ?? 0,
    width: image.width,
    height: image.height,
  }
  const originalSrc = object.maskOriginalSrc ?? image.getSrc()
  const source = object.maskOriginalSrc ? (object.maskCrop ?? currentCrop) : currentCrop
  const sourceImage = await loadHtmlImage(originalSrc)

  if (mask === 'none' && !object.maskOriginalSrc) {
    image.set('clipPath', undefined)
    image.dirty = true
    canvas.requestRenderAll()
    return
  }

  const output = document.createElement('canvas')
  output.width = Math.max(1, Math.round(source.width))
  output.height = Math.max(1, Math.round(source.height))
  const context = output.getContext('2d')
  if (!context) return
  context.drawImage(
    sourceImage,
    source.x,
    source.y,
    source.width,
    source.height,
    0,
    0,
    output.width,
    output.height,
  )

  if (mask !== 'none') {
    context.globalCompositeOperation = 'destination-in'
    context.fillStyle = '#000000'
    const centerX = output.width / 2
    const centerY = output.height / 2
    if (mask === 'circle') {
      context.beginPath()
      context.arc(centerX, centerY, Math.min(output.width, output.height) / 2, 0, Math.PI * 2)
      context.fill()
    } else if (mask === 'rounded') {
      const radius = Math.min(output.width, output.height) * 0.14
      context.beginPath()
      context.roundRect(0, 0, output.width, output.height, radius)
      context.fill()
    } else {
      const outer = Math.min(output.width, output.height) / 2
      const inner = outer * 0.45
      context.beginPath()
      for (let index = 0; index < 10; index += 1) {
        const radius = index % 2 === 0 ? outer : inner
        const angle = (Math.PI / 5) * index - Math.PI / 2
        const x = centerX + Math.cos(angle) * radius
        const y = centerY + Math.sin(angle) * radius
        if (index === 0) context.moveTo(x, y)
        else context.lineTo(x, y)
      }
      context.closePath()
      context.fill()
    }
  }

  const masked = await loadHtmlImage(output.toDataURL('image/png'))
  image.setElement(masked)
  image.set({
    cropX: 0,
    cropY: 0,
    width: output.width,
    height: output.height,
    scaleX: mask === 'none' ? previousWidth / (source.width || 1) : previousWidth / output.width,
    scaleY:
      mask === 'none' ? previousHeight / (source.height || 1) : previousHeight / output.height,
    clipPath: undefined,
  })
  object.maskKind = mask
  object.maskOriginalSrc = originalSrc
  object.maskCrop = source
  applyImageFilters(object)
  image.dirty = true
  object.setCoords()
  canvas.requestRenderAll()
  refreshLayers()
  syncSelection()
  commitHistory()
  emit('dirty')
}

/**
 * 按指定比例裁剪选中图片。
 */
function cropImage(ratio: number | null): void {
  if (!canvas) return
  const object = canvas.getActiveObject() as unknown as StudioObject | null
  if (!object || object.type !== 'image') return
  const image = object as unknown as FabricImage
  const element = image.getElement() as HTMLImageElement
  const sourceWidth = element.naturalWidth || image.width
  const sourceHeight = element.naturalHeight || image.height
  const previousWidth = image.getScaledWidth()
  const previousHeight = image.getScaledHeight()

  let cropWidth = sourceWidth
  let cropHeight = sourceHeight
  if (ratio && ratio > 0) {
    if (sourceWidth / sourceHeight > ratio) {
      cropWidth = sourceHeight * ratio
    } else {
      cropHeight = sourceWidth / ratio
    }
  }

  const scale = Math.min(previousWidth / cropWidth, previousHeight / cropHeight)
  image.set({
    cropX: (sourceWidth - cropWidth) / 2,
    cropY: (sourceHeight - cropHeight) / 2,
    width: cropWidth,
    height: cropHeight,
    scaleX: scale,
    scaleY: scale,
  })
  image.dirty = true
  object.setCoords()
  canvas.requestRenderAll()
  refreshLayers()
  syncSelection()
  commitHistory()
  emit('dirty')
}

/**
 * 开启或关闭手绘模式。
 */
function setDrawingMode(enabled: boolean): void {
  if (!canvas) return
  canvas.isDrawingMode = enabled
  canvas.selection = !enabled
  if (enabled) {
    canvas.discardActiveObject()
    syncSelection()
    if (!canvas.freeDrawingBrush) canvas.freeDrawingBrush = new PencilBrush(canvas)
  }
  canvas.requestRenderAll()
}

/**
 * 设置画笔的颜色与粗细。
 */
function setBrush(options: { color: string; width: number }): void {
  if (!canvas?.freeDrawingBrush) return
  canvas.freeDrawingBrush.color = options.color
  canvas.freeDrawingBrush.width = options.width
}

/**
 * 清空画布上的所有对象。
 */
function clearCanvas(): void {
  if (!canvas) return
  suppressHistory = true
  try {
    canvas.discardActiveObject()
    for (const object of [...canvas.getObjects()]) canvas.remove(object)
  } finally {
    suppressHistory = false
  }
  canvas.requestRenderAll()
  refreshLayers()
  syncSelection()
  commitHistory()
  emit('dirty')
}

/**
 * 导出当前画布页面的状态快照。
 */
function getStageState(): DesignStageSnapshot | null {
  if (!canvas) return null
  return {
    stageId: currentStageId,
    canvas: canvas.toObject(CUSTOM_PROPS) as Record<string, unknown>,
    canvasWidth: canvas.getWidth(),
    canvasHeight: canvas.getHeight(),
  }
}

/**
 * 生成设计的缩略图数据地址。
 */
async function getThumbnail(): Promise<string> {
  if (!canvas || !imageElement) return ''
  const width = canvas.getWidth()
  const height = canvas.getHeight()
  const output = document.createElement('canvas')
  output.width = width
  output.height = height
  const context = output.getContext('2d')
  if (!context) return ''

  context.fillStyle = '#efe9df'
  context.fillRect(0, 0, width, height)
  context.drawImage(imageElement, 0, 0, width, height)

  const designUrl = canvas.toDataURL({ format: 'png', multiplier: 1 })
  const designImage = await loadHtmlImage(designUrl)
  context.save()
  context.beginPath()
  context.rect(printLeft.value, printTop.value, printWidth.value, printHeight.value)
  context.clip()
  context.drawImage(designImage, 0, 0, width, height)
  context.restore()

  return output.toDataURL('image/jpeg', 0.85)
}

/**
 * 把画布缩放到适合容器的比例。
 */
function fit(): void {
  void fitCanvas()
}

/**
 * 处理工作室的键盘快捷键。
 */
function handleKeydown(event: KeyboardEvent): void {
  if (!isLoaded || ensureEditingGuard()) return
  if (event.key === 'Escape' && canvas?.isDrawingMode) {
    setDrawingMode(false)
    return
  }
  const meta = event.metaKey || event.ctrlKey
  if (meta && event.key.toLowerCase() === 'a') {
    event.preventDefault()
    selectAll()
    return
  }
  if (meta && event.key.toLowerCase() === 'g') {
    event.preventDefault()
    if (event.shiftKey) ungroupSelected()
    else groupSelected()
    return
  }
  if (meta && event.key.toLowerCase() === 'z') {
    event.preventDefault()
    if (event.shiftKey) void redo()
    else void undo()
    return
  }
  if (meta && event.key.toLowerCase() === 'd') {
    event.preventDefault()
    void duplicateSelected()
    return
  }
  if (event.key === 'Delete' || event.key === 'Backspace') {
    event.preventDefault()
    deleteSelected()
    return
  }
  if (event.key === 'Escape') {
    canvas?.discardActiveObject()
    canvas?.requestRenderAll()
    syncSelection()
    return
  }
  if (event.key.startsWith('Arrow') && canvas) {
    const active = canvas.getActiveObject() as unknown as StudioObject | null
    if (!active || active.locked) return
    event.preventDefault()
    const step = event.shiftKey ? 10 : 1
    const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0
    const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0
    active.set({
      left: (active.left ?? 0) + dx,
      top: (active.top ?? 0) + dy,
    })
    active.setCoords()
    canvas.requestRenderAll()
    commitHistory()
    emit('dirty')
  }
}

/**
 * 在窗口尺寸变化时更新画布布局。
 */
function handleResize(): void {
  if (resizeTimer) clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    if (!canvas || !isLoaded) return
    void fitCanvas()
  }, 180)
}

/**
 * 组件挂载后初始化画布、加载步骤并注册事件监听。
 */
onMounted(async () => {
  if (!canvasEl.value) return
  FabricObject.ownDefaults.borderColor = '#ff4d00'
  FabricObject.ownDefaults.cornerColor = '#fffdf8'
  FabricObject.ownDefaults.cornerStrokeColor = '#ff4d00'
  FabricObject.ownDefaults.cornerStyle = 'circle'
  FabricObject.ownDefaults.transparentCorners = false
  FabricObject.ownDefaults.cornerSize = 10
  FabricObject.ownDefaults.borderScaleFactor = 1.5
  canvas = new Canvas(canvasEl.value, {
    selection: true,
    preserveObjectStacking: true,
    backgroundColor: 'transparent',
    allowTouchScrolling: true,
  })

  canvas.on('selection:created', syncSelection)
  canvas.on('selection:updated', syncSelection)
  canvas.on('selection:cleared', syncSelection)
  canvas.on('object:moving', (event) => {
    if (event.target) {
      clampToPrintArea(event.target)
      if (props.autoSnap) snapObject(event.target)
    }
  })
  canvas.on('object:modified', () => {
    refreshLayers()
    syncSelection()
    commitHistory()
    emit('dirty')
  })
  canvas.on('object:added', () => {
    if (!suppressHistory) {
      refreshLayers()
      commitHistory()
    }
  })
  canvas.on('object:removed', () => {
    if (!suppressHistory) {
      refreshLayers()
      commitHistory()
    }
  })
  canvas.on('text:changed', () => {
    refreshLayers()
    syncSelection()
    commitHistory()
  })
  canvas.on('path:created', (event) => {
    markObject(event.path as FabricObject, DesignObjectKind.Shape, t('studio.drawing'))
    refreshLayers()
    commitHistory()
    emit('dirty')
  })

  await document.fonts.ready.catch(() => undefined)
  await loadStage(props.stage, props.initialState ?? null)

  resizeObserver = new ResizeObserver(handleResize)
  if (shell.value) resizeObserver.observe(shell.value)
  window.addEventListener('keydown', handleKeydown)
})

/**
 * 切换设计步骤时重新加载画布内容。
 */
watch(
  () => props.stage.id,
  async () => {
    await loadStage(props.stage, props.initialState ?? null)
  },
)

/**
 * 缩放比例变化时重新计算画布偏移并刷新渲染。
 */
watch(
  () => props.zoom,
  async () => {
    await nextTick()
    canvas?.calcOffset()
    canvas?.requestRenderAll()
  },
)

/**
 * 组件卸载前清理事件监听、定时器与画布资源。
 */
onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
  resizeObserver?.disconnect()
  if (historyTimer) clearTimeout(historyTimer)
  if (resizeTimer) clearTimeout(resizeTimer)
  void canvas?.dispose()
  canvas = null
})

defineExpose<StudioCanvasHandle>({
  addText,
  addQrCode,
  addImage,
  addClipart,
  addShape,
  applyTemplate,
  undo,
  redo,
  deleteSelected,
  duplicateSelected,
  selectLayer,
  toggleVisibility,
  toggleLock,
  moveLayer,
  renameLayer,
  updateSelected,
  replaceSelectedImage,
  applyImageMask,
  cropImage,
  setDrawingMode,
  setBrush,
  clearCanvas,
  selectAll,
  groupSelected,
  ungroupSelected,
  getStageState,
  getThumbnail,
  fit,
})
</script>

<template>
  <div
    ref="shell"
    class="relative flex h-full w-full items-center justify-center overflow-auto p-3 sm:p-6"
  >
    <div
      class="relative shrink-0"
      :style="{ width: `${stageWidth * zoom}px`, height: `${stageHeight * zoom}px` }"
    >
      <div
        class="relative overflow-hidden rounded-2xl bg-[#efe9df] shadow-[0_24px_80px_-30px_rgba(25,23,19,0.45)]"
        :style="{
          width: `${stageWidth}px`,
          height: `${stageHeight}px`,
          transform: `scale(${zoom})`,
          transformOrigin: 'top left',
        }"
      >
        <img
          :src="stage.imageUrl"
          :alt="stage.alt"
          class="pointer-events-none absolute inset-0 size-full object-contain select-none"
          draggable="false"
        />
        <canvas ref="canvasEl" class="absolute inset-0" />
        <div
          v-if="showPrintArea && printWidth > 0"
          class="pointer-events-none absolute inset-0"
          aria-hidden="true"
        >
          <div class="absolute border border-dashed border-brand-500/70" :style="printAreaStyle">
            <span
              class="absolute -top-5 left-0 rounded-full bg-brand-500 px-2 py-0.5 text-[8px] font-bold tracking-[0.14em] text-white uppercase"
            >
              {{ t('studio.printArea') }}
            </span>
            <span class="absolute -top-px -left-px size-2 border-t-2 border-l-2 border-brand-500" />
            <span
              class="absolute -top-px -right-px size-2 border-t-2 border-r-2 border-brand-500"
            />
            <span
              class="absolute -bottom-px -left-px size-2 border-b-2 border-l-2 border-brand-500"
            />
            <span
              class="absolute -right-px -bottom-px size-2 border-r-2 border-b-2 border-brand-500"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
:deep(.canvas-container) {
  position: absolute !important;
  top: 0;
  left: 0;
}

:deep(.canvas-container .lower-canvas),
:deep(.canvas-container .upper-canvas) {
  border-radius: 1rem;
}
</style>
