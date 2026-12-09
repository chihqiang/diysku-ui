/** 设计工作室主页面。 */
<script setup lang="ts">
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleHelp,
  Download,
  Eye,
  EyeOff,
  Group as GroupIcon,
  Image as ImageIcon,
  Layers,
  Magnet,
  Maximize2,
  Menu,
  Minus,
  Palette,
  Pencil,
  Plus,
  Redo2,
  Save,
  Share2,
  Shapes,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Type,
  Undo2,
  Ungroup,
} from 'lucide-vue-next'
import { computed, ref, watch, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import Logo from '@/components/ui/Logo.vue'
import LanguageSwitcher from '@/components/ui/LanguageSwitcher.vue'
import Modal from '@/components/ui/Modal.vue'
import SideSheet from '@/components/ui/SideSheet.vue'
import Spinner from '@/components/ui/Spinner.vue'
import { Button } from '@/components/ui/button'
import StudioCanvas from '@/components/studio/StudioCanvas.vue'
import StudioExportDialog from '@/components/studio/StudioExportDialog.vue'
import StudioFileMenu from '@/components/studio/StudioFileMenu.vue'
import StudioHelpDialog from '@/components/studio/StudioHelpDialog.vue'
import StudioShareDialog from '@/components/studio/StudioShareDialog.vue'
import StudioProperties from '@/components/studio/StudioProperties.vue'
import StudioToolPanel from '@/components/studio/StudioToolPanel.vue'
import {
  getProductById,
  getProductBySlug,
  listCategories,
  listProducts,
  listCliparts,
  listFonts,
  listTemplates,
} from '@/services/catalog.service'
import { getDesign, saveDesign } from '@/services/design-storage'
import { getSharedDesign, saveSharedDesign, type SharedDesign } from '@/services/share-storage'
import { useAuthStore } from '@/stores/auth'
import { useCartStore } from '@/stores/cart'
import {
  CategoryType,
  Currency,
  DesignStatus,
  ProductStatus,
  ShapeKind,
  type Clipart,
  type Design,
  type DesignLayerSummary,
  type DesignStageSnapshot,
  type DesignTemplate,
  type ImageMask,
  TextEffect,
  type StudioGroupingState,
  type Product,
  type StudioExportOptions,
  type StudioCanvasHandle,
  type StudioSelection,
  type StudioTool,
} from '@/types'
import { clone } from '@/utils/async'
import { useLabels } from '@/composables/useLabels'
import { createId } from '@/utils/id'
import { createDesignFile, parseDesignFile } from '@/utils/design-file'
import { exportStudioStages } from '@/utils/studio-export'
import { formatMoney } from '@/utils/money'
import {
  calculateUnitPrice,
  findVariant,
  getDefaultOptions,
  getOptionSelection,
} from '@/utils/pricing'

const route = useRoute()
const router = useRouter()
const cart = useCartStore()
const auth = useAuthStore()
const queryClient = useQueryClient()
const { t } = useI18n()
const labels = useLabels()

/** URL 中的商品标识参数。 */
const productParam = computed(() =>
  typeof route.params.slug === 'string' && route.params.slug
    ? route.params.slug
    : 'classic-cotton-tee',
)

/** URL 中的设计 ID 参数。 */
const designParam = computed(() =>
  typeof route.query.design === 'string' ? route.query.design : null,
)

/** URL 中的分享设计参数。 */
const shareParam = computed(() =>
  typeof route.query.share === 'string' ? route.query.share : null,
)
const sharedApplied = ref(!shareParam.value)

const canvasRef = ref<StudioCanvasHandle | null>(null)
const activeStageId = ref('')
const stageStates = ref<Record<string, DesignStageSnapshot>>({})
const activeTool = ref<StudioTool>('templates')
const mobilePanelOpen = ref(false)
const mobilePropertiesOpen = ref(false)
const layers = ref<DesignLayerSummary[]>([])
const selection = ref<StudioSelection | null>(null)
const designName = ref('')
const designId = ref<string | null>(null)
const designCreatedAt = ref<string | null>(null)
const dirty = ref(false)
const saving = ref(false)
const adding = ref(false)
const addedOpen = ref(false)
const templatePrice = ref(0)
const showPrintArea = ref(true)
const autoSnap = ref(true)
const zoom = ref(1)
const canUndo = ref(false)
const canRedo = ref(false)
const grouping = ref<StudioGroupingState>({
  count: 0,
  canGroup: false,
  canUngroup: false,
  isGroup: false,
})
const drawingMode = ref(false)
const brushColor = ref('#191713')
const brushWidth = ref(6)
const quantity = ref(1)
const optionSelection = ref<Record<string, string>>({})
const printingIds = ref<string[]>([])
const addedSummary = ref({ name: '', total: 0, thumbnail: '' })
const exportOpen = ref(false)
const exporting = ref(false)
const shareOpen = ref(false)
const shareBusy = ref(false)
const shareLink = ref('')
const shareTitle = ref('')
const helpOpen = ref(false)
const canvasRevision = ref(0)

const { data: product, isPending: productLoading } = useQuery({
  queryKey: computed(() => ['studio-product', productParam.value]),
  queryFn: async () => {
    const value = productParam.value
    return (
      (await getProductBySlug(value)) ??
      (await getProductById(value)) ??
      (await getProductBySlug('classic-cotton-tee'))
    )
  },
})

const { data: studioProducts } = useQuery({
  queryKey: ['studio-products'],
  queryFn: () => listProducts({ pageSize: 100, status: ProductStatus.Active }),
})

const { data: templates } = useQuery({
  queryKey: ['studio-templates'],
  queryFn: () => listTemplates(),
})

const { data: cliparts } = useQuery({
  queryKey: ['studio-cliparts'],
  queryFn: () => listCliparts(),
})

const { data: fonts } = useQuery({
  queryKey: ['studio-fonts'],
  queryFn: listFonts,
})

const { data: categories } = useQuery({
  queryKey: ['studio-clipart-categories'],
  queryFn: () => listCategories(CategoryType.Clipart),
})

const { data: existingDesign, isPending: designLoading } = useQuery({
  queryKey: computed(() => ['studio-design', designParam.value]),
  queryFn: () => getDesign(designParam.value ?? ''),
  enabled: computed(() => Boolean(designParam.value)),
})

const { data: sharedDesign, isPending: shareLoading } = useQuery({
  queryKey: computed(() => ['studio-share', shareParam.value]),
  queryFn: () => getSharedDesign(shareParam.value ?? ''),
  enabled: computed(() => Boolean(shareParam.value)),
})

/**
 * 根据当前商品更新浏览器标签标题。
 */
watchEffect(() => {
  if (!product.value) return
  document.title = t('studio.documentTitle', {
    product: product.value.name,
  })
})

/** 当前激活的设计步骤。 */
const activeStage = computed(() => {
  const stages = product.value?.stages ?? []
  return stages.find((stage) => stage.id === activeStageId.value) ?? stages[0]
})

/** 当前步骤的初始画布状态。 */
const stageInitial = computed(() =>
  activeStage.value ? (stageStates.value[activeStage.value.id] ?? null) : null,
)

/** 画布是否已准备就绪。 */
const canvasReady = computed(
  () =>
    Boolean(product.value) &&
    (!designParam.value || !designLoading.value) &&
    (!shareParam.value || (!shareLoading.value && sharedApplied.value)),
)

/** 当前选中的商品规格。 */
const optionsSelection = computed(() =>
  product.value ? getOptionSelection(product.value, optionSelection.value) : [],
)

/** 当前选中的商品变体。 */
const selectedVariant = computed(() =>
  product.value ? findVariant(product.value, optionSelection.value) : undefined,
)

/** 当前选中的变体是否无货。 */
const variantUnavailable = computed(() =>
  Boolean(selectedVariant.value && !selectedVariant.value.available),
)

/** 当前商品单价。 */
const unitPrice = computed(() =>
  product.value
    ? calculateUnitPrice(
        product.value,
        optionsSelection.value,
        printingIds.value,
        0,
        quantity.value,
      )
    : 0,
)

/** 当前商品小计金额。 */
const itemTotal = computed(() => (unitPrice.value + templatePrice.value) * quantity.value)

/** 包含有效内容的设计步骤数量。 */
const stageCount = computed(() => {
  const states = { ...stageStates.value }
  return Math.max(
    1,
    Object.values(states).filter((state) => {
      const objects = (state.canvas as { objects?: unknown[] }).objects
      return Array.isArray(objects) && objects.length > 0
    }).length,
  )
})

const tools = computed<{ tool: StudioTool; label: string; icon: typeof Type }[]>(() => [
  { tool: 'product', label: t('studio.product'), icon: ShoppingBag },
  { tool: 'templates', label: t('studio.templates'), icon: Palette },
  { tool: 'text', label: t('studio.text'), icon: Type },
  { tool: 'images', label: t('studio.images'), icon: ImageIcon },
  { tool: 'cliparts', label: t('studio.cliparts'), icon: Sparkles },
  { tool: 'shapes', label: t('studio.shapes'), icon: Shapes },
  { tool: 'drawing', label: t('studio.drawing'), icon: Pencil },
  { tool: 'layers', label: t('studio.layers'), icon: Layers },
])

/**
 * 把已保存的设计载入到指定商品。
 */
function applyDesign(design: Design, forProduct: Product): void {
  designId.value = design.id
  designName.value = design.name
  designCreatedAt.value = design.createdAt
  stageStates.value = clone(design.document.stages)
  const preferred = design.document.activeStageId
  activeStageId.value = forProduct.stages.some((stage) => stage.id === preferred)
    ? preferred
    : (forProduct.stages[0]?.id ?? '')
  dirty.value = false
}

/**
 * 按商品初始化工作室画布。
 */
function initProduct(value: Product): void {
  optionSelection.value = getDefaultOptions(value)
  for (const option of value.options) {
    const fromQuery = route.query[option.id]
    if (typeof fromQuery === 'string' && option.values.some((item) => item.id === fromQuery)) {
      optionSelection.value[option.id] = fromQuery
    }
  }
  const printingQuery =
    typeof route.query.printing === 'string' ? route.query.printing.split(',') : []
  const selectedPrintings = value.printings
    .filter((item) => printingQuery.includes(item.id))
    .map((item) => item.id)
  printingIds.value = selectedPrintings.length
    ? selectedPrintings
    : value.printings[0]
      ? [value.printings[0].id]
      : []
  quantity.value = 1
  templatePrice.value = 0
  if (!designId.value) {
    activeStageId.value = value.stages[0]?.id ?? ''
    designName.value = t('studio.defaultDesignName', { product: value.name })
  }
}

/**
 * 商品就绪后初始化设计，并应用已保存或分享的设计。
 */
watch(
  product,
  (value) => {
    if (!value) return
    initProduct(value)
    if (sharedDesign.value) applySharedDesign(sharedDesign.value)
    else if (existingDesign.value) applyDesign(existingDesign.value, value)
  },
  { immediate: true },
)

/**
 * 已保存的设计变化时应用到画布。
 */
watch(existingDesign, (design) => {
  if (design && product.value && !sharedDesign.value) {
    applyDesign(design, product.value)
    templatePrice.value = 0
  }
})

/**
 * 载入他人分享的设计方案。
 */
function applySharedDesign(shared: SharedDesign): void {
  if (!product.value) return
  stageStates.value = clone(shared.document.stages)
  const preferred = shared.document.activeStageId
  activeStageId.value = product.value.stages.some((stage) => stage.id === preferred)
    ? preferred
    : (product.value.stages[0]?.id ?? '')
  designName.value = shared.title
  designId.value = null
  designCreatedAt.value = null
  dirty.value = false
  sharedApplied.value = true
}

/**
 * 分享设计变化时应用到画布并给出提示。
 */
watch(
  sharedDesign,
  (shared) => {
    if (shared && product.value) {
      applySharedDesign(shared)
      toast.success(t('studio.sharedLoaded'))
    } else if (shareParam.value) {
      sharedApplied.value = true
    }
  },
  { immediate: true },
)

/**
 * 切换当前工作室工具。
 */
function selectTool(tool: StudioTool): void {
  if (tool !== 'drawing' && drawingMode.value) {
    drawingMode.value = false
    canvasRef.value?.setDrawingMode(false)
  }
  activeTool.value = tool
  mobilePanelOpen.value = true
}

/**
 * 放大工作室画布。
 */
function zoomIn(): void {
  zoom.value = Math.min(2, Number((zoom.value + 0.1).toFixed(2)))
}

/**
 * 缩小工作室画布。
 */
function zoomOut(): void {
  zoom.value = Math.max(0.5, Number((zoom.value - 0.1).toFixed(2)))
}

/**
 * 把工作室画布缩放至合适比例。
 */
function fitZoom(): void {
  zoom.value = 1
  canvasRef.value?.fit()
}

/**
 * 切换手绘模式。
 */
function toggleDrawing(): void {
  drawingMode.value = !drawingMode.value
  canvasRef.value?.setDrawingMode(drawingMode.value)
  if (drawingMode.value) {
    canvasRef.value?.setBrush({ color: brushColor.value, width: brushWidth.value })
  }
}

/**
 * 更新画笔的颜色与粗细。
 */
function changeBrush(options: { color: string; width: number }): void {
  brushColor.value = options.color
  brushWidth.value = options.width
  canvasRef.value?.setBrush(options)
}

/**
 * 切换当前编辑的画布页面。
 */
function switchStage(stageId: string): void {
  if (stageId === activeStageId.value) return
  if (drawingMode.value) {
    drawingMode.value = false
    canvasRef.value?.setDrawingMode(false)
  }
  const current = canvasRef.value?.getStageState()
  if (current) stageStates.value = { ...stageStates.value, [current.stageId]: current }
  activeStageId.value = stageId
}

/**
 * 切换商品规格选项。
 */
function changeOption(optionId: string, valueId: string): void {
  optionSelection.value = { ...optionSelection.value, [optionId]: valueId }
  dirty.value = true
}

/**
 * 切换当前定制的商品。
 */
async function changeProduct(slug: string): Promise<void> {
  if (!product.value || slug === product.value.slug) return
  if (dirty.value) {
    await persistDesign(DesignStatus.Saved).catch(() => undefined)
  }
  designId.value = null
  designCreatedAt.value = null
  stageStates.value = {}
  designName.value = ''
  if (drawingMode.value) {
    drawingMode.value = false
    canvasRef.value?.setDrawingMode(false)
  }
  await router.push({ name: 'studio', params: { slug } })
}

/**
 * 切换商品的印刷工艺。
 */
function changePrinting(id: string): void {
  const selected = printingIds.value.includes(id)
  if (selected && printingIds.value.length === 1) return
  printingIds.value = selected
    ? printingIds.value.filter((item) => item !== id)
    : [...printingIds.value, id]
  dirty.value = true
}

/**
 * 修改定制商品的数量。
 */
function changeQuantity(value: number): void {
  quantity.value = Math.min(20, Math.max(1, value))
}

/**
 * 将设计模板应用到当前画布。
 */
async function applyTemplate(
  template: DesignTemplate,
  mode: 'append' | 'replace' = 'append',
): Promise<void> {
  if (!canvasRef.value) return
  await canvasRef.value.applyTemplate(template, cliparts.value ?? [], mode)
  if (template.price > 0) templatePrice.value = Math.max(templatePrice.value, template.price)
  toast.success(t('studio.templateAdded', { name: template.name }))
}

/**
 * 向画布添加贴纸图形。
 */
function addClipart(clipart: Clipart, fill = '#191713'): void {
  canvasRef.value?.addClipart(clipart, fill)
}

/**
 * 向画布添加指定形状。
 */
function addShape(kind: ShapeKind): void {
  canvasRef.value?.addShape(kind)
}

/**
 * 向画布添加预设样式的文字。
 */
function addText(preset: 'heading' | 'subheading' | 'body' | 'script', effect?: TextEffect): void {
  canvasRef.value?.addText(preset, effect)
}

/**
 * 在画布上生成二维码。
 */
function addQrCode(text: string): void {
  void canvasRef.value?.addQrCode(text)
}

/**
 * 按图片地址向画布添加图片。
 */
function addImage(src: string): void {
  void canvasRef.value?.addImage(src)
}

/**
 * 按标识符选中图层。
 */
function selectLayer(id: string): void {
  canvasRef.value?.selectLayer(id)
}

/**
 * 切换图层的显示状态。
 */
function toggleVisibility(id: string): void {
  canvasRef.value?.toggleVisibility(id)
}

/**
 * 切换图层的锁定状态。
 */
function toggleLock(id: string): void {
  canvasRef.value?.toggleLock(id)
}

/**
 * 调整图层在列表中的顺序。
 */
function moveLayer(id: string, direction: 'up' | 'down'): void {
  canvasRef.value?.moveLayer(id, direction)
}

/**
 * 修改指定图层的名称。
 */
function renameLayer(id: string, name: string): void {
  canvasRef.value?.renameLayer(id, name)
}

/**
 * 删除指定图层。
 */
function deleteLayer(id: string): void {
  canvasRef.value?.selectLayer(id)
  canvasRef.value?.deleteSelected()
}

/**
 * 把属性修改同步到画布选中对象。
 */
function updateSelection(patch: Partial<StudioSelection>): void {
  void canvasRef.value?.updateSelected(patch)
}

/**
 * 替换选中对象的图片。
 */
function replaceImage(src: string): void {
  void canvasRef.value?.replaceSelectedImage(src)
}

/**
 * 为选中图片应用蒙版效果。
 */
function applyImageMask(mask: ImageMask): void {
  canvasRef.value?.applyImageMask(mask)
}

/**
 * 按指定比例裁剪选中图片。
 */
function cropImage(ratio: number | null): void {
  canvasRef.value?.cropImage(ratio)
}

/**
 * 收集各画布页面的快照数据。
 */
function collectStageStates(): Record<string, DesignStageSnapshot> {
  const states = { ...stageStates.value }
  const current = canvasRef.value?.getStageState()
  if (current) states[current.stageId] = current
  stageStates.value = states
  return states
}

/**
 * 把当前设计下载为文件。
 */
function saveDesignAsFile(): void {
  if (!product.value) return
  if (drawingMode.value) {
    drawingMode.value = false
    canvasRef.value?.setDrawingMode(false)
  }
  const stages = collectStageStates()
  const file = createDesignFile(designName.value, product.value.slug, {
    version: 1,
    productId: product.value.id,
    activeStageId: activeStageId.value,
    stages,
  })
  const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${product.value.slug || 'design'}.diys.json`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  toast.success(t('studio.fileSaved'))
}

/**
 * 解析并载入导入的设计文件。
 */
function importDesignFile(text: string): void {
  if (!product.value) return
  try {
    const file = parseDesignFile(text)
    if (file.productSlug && file.productSlug !== product.value.slug) {
      toast.error(t('studio.importProductMismatch'))
      return
    }
    const stageIds = Object.keys(file.document.stages)
    const matches = product.value.stages.some((stage) => stageIds.includes(stage.id))
    if (!matches) {
      toast.error(t('studio.importStageMismatch'))
      return
    }
    stageStates.value = clone(file.document.stages)
    activeStageId.value = stageIds.includes(file.document.activeStageId)
      ? file.document.activeStageId
      : (product.value.stages.find((stage) => stageIds.includes(stage.id))?.id ?? '')
    designName.value = file.name
    designId.value = null
    designCreatedAt.value = null
    templatePrice.value = 0
    dirty.value = true
    canvasRevision.value += 1
    toast.success(t('studio.fileImported'))
  } catch {
    toast.error(t('studio.importFailed'))
  }
}

/**
 * 清空当前画布页面上的对象。
 */
function clearStage(): void {
  if (drawingMode.value) {
    drawingMode.value = false
    canvasRef.value?.setDrawingMode(false)
  }
  canvasRef.value?.clearCanvas()
  toast.success(t('studio.canvasCleared'))
}

/**
 * 按用户选项导出设计文件。
 */
async function handleExport(options: StudioExportOptions): Promise<void> {
  if (!product.value || exporting.value) return
  if (drawingMode.value) {
    drawingMode.value = false
    canvasRef.value?.setDrawingMode(false)
  }
  exporting.value = true
  try {
    const states = collectStageStates()
    const stages =
      options.scope === 'all'
        ? product.value.stages
        : product.value.stages.filter((stage) => stage.id === activeStageId.value)
    const sources = stages.map((stage) => ({
      stage,
      snapshot: states[stage.id] ?? {
        stageId: stage.id,
        canvas: { version: '7.4.0', objects: [] },
        canvasWidth: activeStage.value?.printArea.width
          ? Math.max(1, Math.round(760 * stage.printArea.width))
          : 600,
        canvasHeight: 600,
      },
    }))
    const count = await exportStudioStages(sources, options, designName.value)
    toast.success(t('studio.exportDone', { count }))
    exportOpen.value = false
  } catch {
    toast.error(t('studio.exportFailed'))
  } finally {
    exporting.value = false
  }
}

/**
 * 打开设计分享对话框。
 */
function openShare(): void {
  if (drawingMode.value) {
    drawingMode.value = false
    canvasRef.value?.setDrawingMode(false)
  }
  shareTitle.value = designName.value
  shareLink.value = ''
  shareOpen.value = true
}

/**
 * 为当前设计生成分享记录。
 */
async function createShare(): Promise<void> {
  if (!product.value || shareBusy.value) return
  shareBusy.value = true
  try {
    const design = await persistDesign(DesignStatus.Saved)
    if (!design) return
    const shared = await saveSharedDesign(design, product.value.slug, shareTitle.value)
    const href = router.resolve({
      name: 'studio',
      params: { slug: product.value.slug },
      query: { share: shared.id },
    }).href
    shareLink.value = `${window.location.origin}${href}`
    toast.success(t('studio.shareCreated'))
  } catch {
    toast.error(t('studio.shareFailed'))
  } finally {
    shareBusy.value = false
  }
}

/**
 * 复制设计分享链接并提示结果。
 */
async function copyShareLink(): Promise<void> {
  if (!shareLink.value) return
  try {
    await navigator.clipboard.writeText(shareLink.value)
    toast.success(t('studio.shareCopied'))
  } catch {
    toast.error(t('studio.shareCopyFailed'))
  }
}

/**
 * 保存当前设计并返回设计数据。
 */
async function persistDesign(status = DesignStatus.Saved): Promise<Design | null> {
  if (!product.value || !canvasRef.value) return null
  const current = canvasRef.value.getStageState()
  const states = { ...stageStates.value }
  if (current) states[current.stageId] = current
  stageStates.value = states

  const thumbnail = await canvasRef.value.getThumbnail()
  const now = new Date().toISOString()
  const id = designId.value ?? createId('design')
  const design: Design = {
    id,
    name: designName.value.trim() || t('studio.defaultDesignName', { product: product.value.name }),
    productId: product.value.id,
    userId: auth.user?.id,
    document: {
      version: 1,
      productId: product.value.id,
      activeStageId: activeStageId.value,
      stages: states,
    },
    thumbnail,
    status,
    createdAt: designCreatedAt.value ?? now,
    updatedAt: now,
  }

  await saveDesign(design)
  designId.value = id
  designCreatedAt.value = design.createdAt
  dirty.value = false
  await queryClient.invalidateQueries({ queryKey: ['account-designs'] })
  return design
}

/**
 * 保存当前设计并给出反馈。
 */
async function handleSave(): Promise<void> {
  if (saving.value || !canvasRef.value) return
  saving.value = true
  try {
    await persistDesign(DesignStatus.Saved)
    toast.success(t('studio.designSaved'))
  } catch {
    toast.error(t('studio.designSaveFailed'))
  } finally {
    saving.value = false
  }
}

/**
 * 保存当前设计并加入购物车。
 */
async function handleAddToCart(): Promise<void> {
  if (variantUnavailable.value) {
    toast.error(t('product.variantUnavailable'))
    return
  }
  if (!product.value || !canvasRef.value || adding.value) return
  adding.value = true
  try {
    const design = await persistDesign(DesignStatus.Saved)
    if (!design) return
    const objectsCount = Object.values(design.document.stages).filter((state) => {
      const objects = (state.canvas as { objects?: unknown[] }).objects
      return Array.isArray(objects) && objects.length > 0
    }).length

    cart.addItem({
      product: product.value,
      selection: optionSelection.value,
      printingIds: printingIds.value,
      design: {
        id: design.id,
        name: design.name,
        thumbnail: design.thumbnail,
        stageCount: Math.max(1, objectsCount),
      },
      designPrice: templatePrice.value,
      quantity: quantity.value,
    })

    addedSummary.value = {
      name: product.value.name,
      total: (unitPrice.value + templatePrice.value) * quantity.value,
      thumbnail: design.thumbnail,
    }
    addedOpen.value = true
    toast.success(t('studio.designAdded'))
  } catch {
    toast.error(t('studio.designAddFailed'))
  } finally {
    adding.value = false
  }
}

/**
 * 接收画布的图层列表变化。
 */
function onLayers(value: DesignLayerSummary[]): void {
  layers.value = value
}

/**
 * 接收画布的选中对象变化。
 */
function onSelection(value: StudioSelection | null): void {
  selection.value = value
}

/**
 * 接收画布的撤销与重做状态变化。
 */
function onHistory(value: { canUndo: boolean; canRedo: boolean }): void {
  canUndo.value = value.canUndo
  canRedo.value = value.canRedo
}

/**
 * 接收画布的分组状态变化。
 */
function onGrouping(value: StudioGroupingState): void {
  grouping.value = value
}

/**
 * 把选中的多个对象组合为一组。
 */
function groupSelected(): void {
  canvasRef.value?.groupSelected()
}

/**
 * 取消选中对象的组合。
 */
function ungroupSelected(): void {
  canvasRef.value?.ungroupSelected()
}

/**
 * 在移动端展开属性面板。
 */
function openProperties(): void {
  mobilePropertiesOpen.value = true
}

/**
 * 关闭提示并继续编辑设计。
 */
function continueDesigning(): void {
  addedOpen.value = false
}

/**
 * 跳转至购物袋页面。
 */
function goToBag(): void {
  addedOpen.value = false
  void router.push('/cart')
}

/**
 * 返回上一个页面。
 */
function goBack(): void {
  if (product.value) void router.push(`/products/${product.value.slug}`)
  else void router.push('/products')
}

/**
 * 修改当前设计的名称。
 */
function renameDesign(value: string): void {
  designName.value = value
  dirty.value = true
}

/**
 * 把当前设计标记为未保存。
 */
function markDirty(): void {
  dirty.value = true
}

/**
 * 统计指定画布页面上的对象数量。
 */
function countObjectsForStage(stageId: string): number {
  const state = stageStates.value[stageId]
  const objects = (state?.canvas as { objects?: unknown[] } | undefined)?.objects
  return Array.isArray(objects) ? objects.length : 0
}
</script>

<template>
  <div class="flex h-dvh flex-col overflow-hidden bg-[#eae5dc] text-ink">
    <!-- 加载状态 -->
    <div v-if="productLoading || !product" class="grid flex-1 place-items-center bg-paper">
      <div class="flex flex-col items-center gap-4">
        <Logo />
        <Spinner />
        <p class="text-xs text-ink-muted">{{ t('studio.warmingUp') }}</p>
      </div>
    </div>

    <template v-else>
      <!-- 顶部栏 -->
      <header
        class="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-paper/10 bg-ink px-3 text-paper sm:px-5"
      >
        <div class="flex min-w-0 items-center gap-2 sm:gap-4">
          <button
            type="button"
            class="grid size-9 shrink-0 place-items-center rounded-full text-paper/70 transition-colors hover:bg-paper/10 hover:text-paper"
            :aria-label="t('studio.backToProduct')"
            @click="goBack"
          >
            <ArrowLeft class="size-4" aria-hidden="true" />
          </button>
          <div class="hidden sm:block">
            <Logo size="sm" theme="dark" />
          </div>
          <span class="hidden h-6 w-px bg-paper/15 sm:block" aria-hidden="true" />
          <div class="min-w-0">
            <p class="truncate text-xs font-semibold text-paper/90">
              {{ product.name }}
            </p>
            <p class="truncate text-[9px] tracking-[0.12em] text-paper/40 uppercase">
              {{ activeStage ? labels.stageName(activeStage) : t('studio.stageFront') }} ·
              {{ t('studio.stageCount', { count: stageCount }) }}
              · {{ dirty ? t('studio.unsaved') : t('studio.saved') }}
            </p>
          </div>
        </div>

        <div class="flex items-center gap-1 sm:gap-2">
          <StudioFileMenu
            @import="importDesignFile"
            @export="saveDesignAsFile"
            @clear="clearStage"
          />
          <button
            type="button"
            class="grid size-9 place-items-center rounded-full text-paper/70 transition-colors hover:bg-paper/10 hover:text-paper"
            :aria-label="t('studio.helpTitle')"
            @click="helpOpen = true"
          >
            <CircleHelp class="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            class="grid size-9 place-items-center rounded-full text-paper/70 transition-colors hover:bg-paper/10 hover:text-paper"
            :aria-label="t('studio.export')"
            @click="exportOpen = true"
          >
            <Download class="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            class="grid size-9 place-items-center rounded-full text-paper/70 transition-colors hover:bg-paper/10 hover:text-paper"
            :aria-label="t('studio.share')"
            @click="openShare"
          >
            <Share2 class="size-4" aria-hidden="true" />
          </button>
          <div class="hidden items-center rounded-full bg-paper/5 p-0.5 sm:flex">
            <button
              type="button"
              class="grid size-8 place-items-center rounded-full text-paper/70 transition-colors hover:bg-paper/10 hover:text-paper disabled:opacity-30"
              :disabled="!canUndo"
              :aria-label="t('studio.undo')"
              @click="canvasRef?.undo()"
            >
              <Undo2 class="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="grid size-8 place-items-center rounded-full text-paper/70 transition-colors hover:bg-paper/10 hover:text-paper disabled:opacity-30"
              :disabled="!canRedo"
              :aria-label="t('studio.redo')"
              @click="canvasRef?.redo()"
            >
              <Redo2 class="size-4" aria-hidden="true" />
            </button>
          </div>

          <div v-if="grouping.canGroup || grouping.canUngroup" class="flex items-center gap-0.5">
            <button
              v-if="grouping.canGroup"
              type="button"
              class="grid size-8 place-items-center rounded-full text-paper/70 transition-colors hover:bg-paper/10 hover:text-paper"
              :aria-label="t('studio.group')"
              @click="groupSelected"
            >
              <GroupIcon class="size-4" aria-hidden="true" />
            </button>
            <button
              v-if="grouping.canUngroup"
              type="button"
              class="grid size-8 place-items-center rounded-full text-paper/70 transition-colors hover:bg-paper/10 hover:text-paper"
              :aria-label="t('studio.ungroup')"
              @click="ungroupSelected"
            >
              <Ungroup class="size-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            class="grid size-9 place-items-center rounded-full transition-colors"
            :class="
              autoSnap
                ? 'bg-paper/10 text-paper'
                : 'text-paper/70 hover:bg-paper/10 hover:text-paper'
            "
            :aria-label="t('studio.autoSnap')"
            :aria-pressed="autoSnap"
            @click="autoSnap = !autoSnap"
          >
            <Magnet class="size-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            class="grid size-9 place-items-center rounded-full text-paper/70 transition-colors hover:bg-paper/10 hover:text-paper"
            :aria-label="showPrintArea ? t('studio.hidePrintArea') : t('studio.showPrintArea')"
            @click="showPrintArea = !showPrintArea"
          >
            <Eye v-if="showPrintArea" class="size-4" aria-hidden="true" />
            <EyeOff v-else class="size-4" aria-hidden="true" />
          </button>

          <Button
            variant="ghost"
            size="sm"
            class="hidden text-paper hover:bg-paper/10 sm:inline-flex"
            :loading="saving"
            @click="handleSave"
          >
            <Save class="size-4" aria-hidden="true" />
            {{ t('studio.save') }}
          </Button>

          <LanguageSwitcher theme="dark" class="hidden sm:inline-flex" />
          <Button
            variant="lime"
            size="sm"
            :loading="adding"
            :disabled="variantUnavailable"
            @click="handleAddToCart"
          >
            <ShoppingBag class="size-4" aria-hidden="true" />
            <span class="hidden sm:inline">{{ t('studio.addToBag') }}</span>
            <span>{{ formatMoney(itemTotal, Currency.USD) }}</span>
          </Button>
        </div>
      </header>

      <div class="relative flex min-h-0 flex-1">
        <!-- 移动端遮罩 -->
        <button
          v-if="mobilePanelOpen"
          type="button"
          class="absolute inset-0 z-30 bg-ink/40 lg:hidden"
          :aria-label="t('nav.closeMenu')"
          @click="mobilePanelOpen = false"
        />

        <!-- 工具侧栏 -->
        <aside
          class="absolute inset-y-0 left-0 z-40 flex w-[344px] max-w-[92vw] shrink-0 border-r border-line bg-cream transition-transform duration-300 lg:static lg:z-auto lg:translate-x-0"
          :class="mobilePanelOpen ? 'translate-x-0' : '-translate-x-full'"
        >
          <nav class="flex w-[76px] shrink-0 flex-col border-r border-line bg-paper/60 py-3">
            <button
              v-for="tool in tools"
              :key="tool.tool"
              type="button"
              class="relative flex flex-col items-center gap-1 px-1 py-3 text-[8px] font-bold tracking-[0.02em] text-ink-muted transition-colors"
              :class="activeTool === tool.tool ? 'text-ink' : 'hover:text-ink'"
              @click="selectTool(tool.tool)"
            >
              <span
                v-if="activeTool === tool.tool"
                class="absolute inset-y-2 left-0 w-0.5 rounded-r bg-brand-500"
                aria-hidden="true"
              />
              <component :is="tool.icon" class="size-[18px]" aria-hidden="true" />
              {{ tool.label }}
            </button>
            <div class="mt-auto px-2">
              <button
                type="button"
                class="flex w-full flex-col items-center gap-1 rounded-xl py-2 text-[8px] font-bold text-ink-muted hover:bg-ink/5"
                @click="mobilePanelOpen = false"
              >
                <Menu class="size-4" aria-hidden="true" />
                {{ t('common.close') }}
              </button>
            </div>
          </nav>

          <div class="min-w-0 flex-1">
            <StudioToolPanel
              :tool="activeTool"
              :product="product"
              :products="studioProducts?.items ?? []"
              :templates="templates ?? []"
              :cliparts="cliparts ?? []"
              :categories="categories ?? []"
              :layers="layers"
              :selection="optionSelection"
              :printing-ids="printingIds"
              :quantity="quantity"
              :unit-price="unitPrice"
              :design-price="templatePrice"
              :selected-layer-id="selection?.id ?? null"
              :variant-sku="selectedVariant?.sku ?? ''"
              :variant-available="!variantUnavailable"
              :drawing-mode="drawingMode"
              :brush-color="brushColor"
              :brush-width="brushWidth"
              @add-text="addText"
              @add-image="addImage"
              @add-qr="addQrCode"
              @add-clipart="addClipart"
              @add-shape="addShape"
              @apply-template="applyTemplate"
              @select-layer="selectLayer"
              @toggle-visibility="toggleVisibility"
              @toggle-lock="toggleLock"
              @move-layer="moveLayer"
              @rename-layer="renameLayer"
              @delete-layer="deleteLayer"
              @change-option="changeOption"
              @change-product="changeProduct"
              @toggle-printing="changePrinting"
              @change-quantity="changeQuantity"
              @add-to-cart="handleAddToCart"
              @toggle-drawing="toggleDrawing"
              @change-brush="changeBrush"
              @close-panel="mobilePanelOpen = false"
            />
          </div>
        </aside>

        <!-- 画布区域 -->
        <main class="flex min-w-0 flex-1 flex-col">
          <div
            class="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-line bg-cream/85 px-3 backdrop-blur sm:px-4"
          >
            <div class="flex items-center gap-1">
              <button
                v-for="stage in product.stages"
                :key="stage.id"
                type="button"
                class="rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors"
                :class="
                  activeStage?.id === stage.id
                    ? 'bg-ink text-paper'
                    : 'text-ink-soft hover:bg-ink/5'
                "
                @click="switchStage(stage.id)"
              >
                {{ labels.stageName(stage) }}
                <span
                  v-if="countObjectsForStage(stage.id)"
                  class="ml-1 inline-block size-1.5 rounded-full bg-brand-500 align-middle"
                />
              </button>
            </div>

            <div class="hidden items-center gap-0.5 rounded-full bg-paper px-1 py-0.5 sm:flex">
              <button
                type="button"
                class="grid size-7 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink"
                :aria-label="t('studio.zoomOut')"
                @click="zoomOut"
              >
                <Minus class="size-3.5" aria-hidden="true" />
              </button>
              <span class="w-9 text-center text-[10px] font-semibold text-ink-muted">
                {{ Math.round(zoom * 100) }}%
              </span>
              <button
                type="button"
                class="grid size-7 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink"
                :aria-label="t('studio.zoomIn')"
                @click="zoomIn"
              >
                <Plus class="size-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                class="grid size-7 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink"
                :aria-label="t('studio.zoomFit')"
                @click="fitZoom"
              >
                <Maximize2 class="size-3" aria-hidden="true" />
              </button>
            </div>

            <div class="flex items-center gap-1">
              <button
                type="button"
                class="grid size-8 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink lg:hidden"
                :aria-label="t('studio.openTools')"
                @click="mobilePanelOpen = true"
              >
                <Menu class="size-4" aria-hidden="true" />
              </button>
              <button
                v-if="selection"
                type="button"
                class="inline-flex items-center gap-1.5 rounded-full bg-paper px-3 py-1.5 text-[10px] font-semibold text-ink hover:bg-paper-deep xl:hidden"
                @click="openProperties"
              >
                <SlidersHorizontal class="size-3" aria-hidden="true" />
                {{ t('studio.editLayer') }}
              </button>
              <span
                class="hidden items-center gap-1.5 rounded-full bg-paper px-2.5 py-1 text-[9px] font-semibold text-ink-muted sm:inline-flex"
              >
                <Sparkles class="size-3 text-brand-500" aria-hidden="true" />
                {{ templatePrice > 0 ? t('studio.templateApplied') : t('studio.printAreaCanvas') }}
              </span>
            </div>
          </div>

          <div class="relative min-h-0 flex-1">
            <StudioCanvas
              v-if="canvasReady && activeStage"
              :key="`${product.id}-${canvasRevision}`"
              ref="canvasRef"
              :stage="activeStage"
              :initial-state="stageInitial"
              :show-print-area="showPrintArea"
              :auto-snap="autoSnap"
              :zoom="zoom"
              @layers="onLayers"
              @selection="onSelection"
              @history="onHistory"
              @grouping="onGrouping"
              @dirty="markDirty"
            />
            <div v-else class="grid h-full place-items-center">
              <Spinner size="lg" />
            </div>
          </div>

          <div
            class="flex h-8 shrink-0 items-center justify-between border-t border-line bg-cream/70 px-3 text-[9px] text-ink-muted sm:px-4"
          >
            <span class="truncate">{{ t('studio.hints') }}</span>
            <span class="hidden sm:inline"
              >{{ activeStage ? labels.stageName(activeStage) : '' }} ·
              {{
                activeStage
                  ? t('studio.width', { value: Math.round(activeStage.printArea.width * 100) })
                  : ''
              }}</span
            >
          </div>
        </main>

        <!-- 桌面端属性面板 -->
        <aside class="hidden w-[300px] shrink-0 border-l border-line bg-cream xl:block">
          <StudioProperties
            :selection="selection"
            :fonts="fonts ?? []"
            :design-name="designName"
            :product-name="product.name"
            :stage-name="activeStage ? labels.stageName(activeStage) : t('studio.stageFront')"
            :saving="saving"
            :dirty="dirty"
            :print-aspect="
              activeStage ? activeStage.printArea.width / activeStage.printArea.height : 1
            "
            @update="updateSelection"
            @rename="renameDesign"
            @save="handleSave"
            @duplicate="canvasRef?.duplicateSelected()"
            @delete="canvasRef?.deleteSelected()"
            @replace-image="replaceImage"
            @mask-image="applyImageMask"
            @crop-image="cropImage"
          />
        </aside>
      </div>

      <!-- 移动端属性面板 -->
      <SideSheet
        v-model:open="mobilePropertiesOpen"
        :title="t('studio.editLayer')"
        side="right"
        class="max-w-sm bg-cream xl:hidden"
      >
        <StudioProperties
          :selection="selection"
          :fonts="fonts ?? []"
          :design-name="designName"
          :product-name="product.name"
          :stage-name="activeStage ? labels.stageName(activeStage) : t('studio.stageFront')"
          :saving="saving"
          :dirty="dirty"
          :print-aspect="
            activeStage ? activeStage.printArea.width / activeStage.printArea.height : 1
          "
          @update="updateSelection"
          @rename="renameDesign"
          @save="handleSave"
          @duplicate="canvasRef?.duplicateSelected()"
          @delete="canvasRef?.deleteSelected()"
          @replace-image="replaceImage"
          @mask-image="applyImageMask"
          @crop-image="cropImage"
          @close-panel="mobilePropertiesOpen = false"
        />
      </SideSheet>

      <!-- 加入购物袋提示 -->
      <Modal
        v-model:open="addedOpen"
        :title="t('studio.addedTitle')"
        :description="t('studio.addedBody')"
      >
        <div class="flex items-center gap-4 rounded-2xl border border-line bg-paper p-3">
          <img
            :src="addedSummary.thumbnail"
            :alt="t('home.imageAlt')"
            class="size-20 rounded-xl border border-line bg-[#efe9df] object-cover"
          />
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-semibold text-ink">{{ addedSummary.name }}</p>
            <p class="mt-0.5 text-[11px] text-ink-muted">
              {{
                t('studio.addedMeta', {
                  count: quantity,
                  design:
                    templatePrice > 0 ? t('studio.templateIncluded') : t('studio.customDesign'),
                })
              }}
            </p>
            <p class="mt-1 text-sm font-semibold text-ink">
              {{ formatMoney(addedSummary.total, Currency.USD) }}
            </p>
          </div>
          <span class="grid size-8 shrink-0 place-items-center rounded-full bg-lime">
            <Check class="size-4 text-ink" aria-hidden="true" />
          </span>
        </div>

        <div class="mt-5 flex flex-col gap-2 sm:flex-row">
          <Button variant="outline" block @click="continueDesigning">{{
            t('studio.keepDesigning')
          }}</Button>
          <Button block @click="goToBag">
            {{ t('common.viewBag') }}
            <ArrowRight class="size-4" aria-hidden="true" />
          </Button>
        </div>
      </Modal>

      <StudioHelpDialog v-model:open="helpOpen" />

      <StudioExportDialog
        v-model:open="exportOpen"
        :stage-count="stageCount"
        :busy="exporting"
        :print-aspect="activeStage ? activeStage.printArea.width / activeStage.printArea.height : 1"
        @export="handleExport"
      />

      <StudioShareDialog
        v-model:open="shareOpen"
        v-model:title="shareTitle"
        :link="shareLink"
        :busy="shareBusy"
        @create="createShare"
        @copy="copyShareLink"
      />
    </template>
  </div>
</template>

<style scoped>
@media (min-width: 1024px) {
  aside {
    transform: none !important;
  }
}
</style>
