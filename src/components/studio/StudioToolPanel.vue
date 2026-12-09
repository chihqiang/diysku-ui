/** 工作室工具面板组件。 */
<script setup lang="ts">
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  Circle as CircleIcon,
  Diamond,
  Eye,
  EyeOff,
  Heart,
  Hexagon,
  Image as ImageIcon,
  Layers,
  Lock,
  Pencil,
  MessageSquare,
  Minus,
  QrCode,
  Shapes,
  Sparkles,
  Square,
  Star as StarIcon,
  Triangle as TriangleIcon,
  Type,
  Unlock,
  Upload,
} from 'lucide-vue-next'
import { computed, nextTick, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import Badge from '@/components/ui/Badge.vue'
import Input from '@/components/ui/Input.vue'
import { Button } from '@/components/ui/button'
import QuantityStepper from '@/components/ui/QuantityStepper.vue'
import Select from '@/components/ui/Select.vue'
import Slider from '@/components/ui/Slider.vue'
import TemplatePreview from '@/components/studio/TemplatePreview.vue'
import ClipartGlyph from '@/components/studio/ClipartGlyph.vue'
import type {
  Category,
  Clipart,
  DesignLayerSummary,
  DesignTemplate,
  Product,
  StudioTool,
} from '@/types'
import { Currency, DesignObjectKind, ProductOptionType, ShapeKind, TextEffect } from '@/types'
import { formatMoney } from '@/utils/money'
import { useLabels } from '@/composables/useLabels'

const { t } = useI18n()
const labels = useLabels()

const props = defineProps<{
  tool: StudioTool
  product: Product
  products: Product[]
  templates: DesignTemplate[]
  cliparts: Clipart[]
  categories: Category[]
  layers: DesignLayerSummary[]
  selection: Record<string, string>
  printingIds: string[]
  quantity: number
  unitPrice: number
  designPrice: number
  selectedLayerId: string | null
  drawingMode: boolean
  brushColor: string
  brushWidth: number
  variantSku: string
  variantAvailable: boolean
  uploading?: boolean
}>()

const emit = defineEmits<{
  'add-text': [preset: 'heading' | 'subheading' | 'body' | 'script', effect?: TextEffect]
  'add-image': [src: string]
  'add-qr': [text: string]
  'toggle-drawing': []
  'change-brush': [options: { color: string; width: number }]
  'add-clipart': [clipart: Clipart, fill?: string]
  'add-shape': [kind: ShapeKind]
  'apply-template': [template: DesignTemplate, mode: 'append' | 'replace']
  'change-product': [slug: string]
  'select-layer': [id: string]
  'toggle-visibility': [id: string]
  'toggle-lock': [id: string]
  'move-layer': [id: string, direction: 'up' | 'down']
  'rename-layer': [id: string, name: string]
  'delete-layer': [id: string]
  'change-option': [optionId: string, valueId: string]
  'toggle-printing': [printingId: string]
  'change-quantity': [quantity: number]
  'add-to-cart': []
  'close-panel': []
}>()

const templateSearch = ref('')
const templateCategory = ref('all')
const templateMode = ref<'append' | 'replace'>('append')
const clipartSearch = ref('')
const clipartCategory = ref('all')
const uploaded = ref<string[]>([])
const imageUrl = ref('')
const qrText = ref('')
const editingLayerId = ref<string | null>(null)
const layerNameDraft = ref('')
const layerNameInput = ref<HTMLInputElement | null>(null)

/**
 * 进入图层的重命名状态。
 */
function startRename(id: string, name: string): void {
  editingLayerId.value = id
  layerNameDraft.value = name
  void nextTick(() => {
    layerNameInput.value?.focus()
    layerNameInput.value?.select()
  })
}

/**
 * 提交图层名称的修改。
 */
function commitRename(): void {
  if (!editingLayerId.value) return
  const name = layerNameDraft.value.trim()
  if (name) emit('rename-layer', editingLayerId.value, name)
  editingLayerId.value = null
}

/**
 * 取消图层重命名并恢复原值。
 */
function cancelRename(): void {
  editingLayerId.value = null
}

/**
 * 保存重命名输入框的引用。
 */
function setRenameInput(element: unknown): void {
  if (element instanceof HTMLInputElement) layerNameInput.value = element
}

const brushPalette = ['#191713', '#fffdf8', '#ff4d00', '#d9f24f', '#2f4b7c', '#b04a5a']

/**
 * 更新画笔设置。
 */
function updateBrush(patch: { color?: string; width?: number }): void {
  emit('change-brush', {
    color: patch.color ?? props.brushColor,
    width: patch.width ?? props.brushWidth,
  })
}

/**
 * 在画布上生成二维码。
 */
function addQrCode(): void {
  const value = qrText.value.trim()
  if (!value) return
  emit('add-qr', value)
  qrText.value = ''
}

/**
 * 按输入的链接添加网络图片。
 */
function addImageUrl(): void {
  const url = imageUrl.value.trim()
  if (!url) return
  emit('add-image', url)
  imageUrl.value = ''
}

/** 按关键词与分类过滤后的模板列表。 */
const filteredTemplates = computed(() => {
  const search = templateSearch.value.trim().toLowerCase()
  return props.templates.filter((template) => {
    if (templateCategory.value !== 'all' && template.categoryId !== templateCategory.value)
      return false
    if (!search) return true
    return `${template.name} ${template.description} ${template.tags.join(' ')}`
      .toLowerCase()
      .includes(search)
  })
})

/** 按关键词与分类过滤后的剪贴画列表。 */
const filteredCliparts = computed(() => {
  const search = clipartSearch.value.trim().toLowerCase()
  return props.cliparts.filter((clipart) => {
    if (clipartCategory.value !== 'all' && clipart.categoryId !== clipartCategory.value)
      return false
    if (!search) return true
    return `${clipart.name} ${clipart.tags.join(' ')}`.toLowerCase().includes(search)
  })
})

/** 模板与剪贴画分类列表。 */
const templateCategories = computed(() =>
  props.categories.filter((category) => category.type === 'clipart'),
)

/**
 * 按图层类型返回对应的图标。
 */
const layerIcon = (kind: string) => {
  switch (kind) {
    case DesignObjectKind.Text:
      return Type
    case DesignObjectKind.Image:
      return ImageIcon
    case DesignObjectKind.Clipart:
      return Sparkles
    default:
      return Shapes
  }
}

const titles = computed<Record<StudioTool, string>>(() => ({
  product: t('studio.product'),
  templates: t('studio.templates'),
  text: t('studio.text'),
  images: t('studio.images'),
  cliparts: t('studio.cliparts'),
  shapes: t('studio.shapes'),
  drawing: t('studio.drawing'),
  layers: t('studio.layers'),
}))

/** 商品下拉选项。 */
const productOptions = computed(() =>
  props.products.length
    ? props.products.map((item) => ({ value: item.slug, label: item.name }))
    : [{ value: props.product.slug, label: props.product.name }],
)

/** 可添加的形状列表。 */
const shapeOptions = computed(() => [
  { kind: ShapeKind.Rectangle, label: t('studio.rectangle'), icon: Square },
  { kind: ShapeKind.Circle, label: t('studio.circle'), icon: CircleIcon },
  { kind: ShapeKind.Triangle, label: t('studio.triangle'), icon: TriangleIcon },
  { kind: ShapeKind.Star, label: t('studio.star'), icon: StarIcon },
  { kind: ShapeKind.Line, label: t('studio.line'), icon: Minus },
  { kind: ShapeKind.Heart, label: t('studio.heart'), icon: Heart },
  { kind: ShapeKind.Hexagon, label: t('studio.hexagon'), icon: Hexagon },
  { kind: ShapeKind.Diamond, label: t('studio.diamond'), icon: Diamond },
  { kind: ShapeKind.Arrow, label: t('studio.arrow'), icon: ArrowRight },
  { kind: ShapeKind.Bubble, label: t('studio.bubble'), icon: MessageSquare },
])

/**
 * 处理用户选择的文件并导入。
 */
function addFile(event: Event): void {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  if (!file.type.startsWith('image/')) return
  if (file.size > 10 * 1024 * 1024) {
    toast.error(t('studio.fileTooLarge'))
    return
  }
  const reader = new FileReader()
  reader.onload = () => {
    if (typeof reader.result === 'string') {
      uploaded.value.push(reader.result)
      emit('add-image', reader.result)
    }
  }
  reader.readAsDataURL(file)
  input.value = ''
}
</script>

<template>
  <div class="flex h-full flex-col">
    <header class="flex items-center justify-between border-b border-line px-5 py-4">
      <div>
        <p class="text-[9px] font-bold tracking-[0.18em] text-ink-muted uppercase">
          {{ t('studio.tools') }}
        </p>
        <h2 class="font-display text-xl leading-tight font-semibold text-ink">
          {{ titles[tool] }}
        </h2>
      </div>
      <button
        type="button"
        class="grid size-8 place-items-center rounded-full text-ink-muted hover:bg-ink/5 lg:hidden"
        :aria-label="t('nav.closeMenu')"
        @click="emit('close-panel')"
      >
        <span class="text-lg leading-none">×</span>
      </button>
    </header>

    <div class="studio-scroll flex-1 overflow-y-auto">
      <!-- 商品 -->
      <div v-if="tool === 'product'" class="space-y-5 p-5">
        <div class="overflow-hidden rounded-2xl border border-line bg-[#efe9df]">
          <img
            :src="product.images[0]"
            :alt="product.name"
            class="aspect-[4/3] w-full object-cover"
          />
        </div>
        <div>
          <div class="flex items-start justify-between gap-3">
            <div>
              <h3 class="font-display text-lg leading-tight font-semibold text-ink">
                {{ product.name }}
              </h3>
              <p class="mt-0.5 text-[11px] text-ink-muted">{{ product.tagline }}</p>
            </div>
            <div class="flex flex-wrap items-center justify-end gap-1.5">
              <Badge v-if="variantSku" tone="outline">{{ variantSku }}</Badge>
              <Badge tone="outline">{{
                t('studio.stageCount', { count: product.stages.length })
              }}</Badge>
            </div>
          </div>
          <p
            v-if="!variantAvailable"
            class="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-[10px] leading-relaxed text-amber-800"
          >
            {{ t('product.variantUnavailable') }}
          </p>
        </div>

        <div>
          <p class="mb-2 text-[11px] font-bold tracking-[0.1em] text-ink uppercase">
            {{ t('studio.productBase') }}
          </p>
          <Select
            :model-value="product.slug"
            :options="productOptions"
            @update:model-value="emit('change-product', $event ?? '')"
          />
          <p class="mt-1.5 text-[10px] leading-relaxed text-ink-muted">
            {{ t('studio.changeProductHint') }}
          </p>
        </div>

        <div v-for="option in product.options" :key="option.id">
          <div class="flex items-center justify-between">
            <p class="text-[11px] font-bold tracking-[0.1em] text-ink uppercase">
              {{ labels.optionName(option.name) }}
            </p>
            <span class="text-[10px] text-ink-muted">
              {{ option.values.find((value) => value.id === selection[option.id])?.label ?? '' }}
            </span>
          </div>
          <div v-if="option.type === ProductOptionType.Color" class="mt-2 flex flex-wrap gap-2">
            <button
              v-for="value in option.values"
              :key="value.id"
              type="button"
              class="grid size-8 place-items-center rounded-full border-2"
              :class="
                selection[option.id] === value.id
                  ? 'border-ink'
                  : 'border-transparent hover:border-ink/20'
              "
              :aria-label="value.label"
              @click="emit('change-option', option.id, value.id)"
            >
              <span
                class="size-5 rounded-full"
                :style="{ backgroundColor: value.swatch ?? value.value }"
              />
            </button>
          </div>
          <div v-else class="mt-2 flex flex-wrap gap-1.5">
            <button
              v-for="value in option.values"
              :key="value.id"
              type="button"
              class="rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors"
              :class="
                selection[option.id] === value.id
                  ? 'border-ink bg-ink text-paper'
                  : 'border-line bg-cream text-ink-soft hover:border-ink/30'
              "
              @click="emit('change-option', option.id, value.id)"
            >
              {{ value.label }}
            </button>
          </div>
        </div>

        <div>
          <p class="mb-2 text-[11px] font-bold tracking-[0.1em] text-ink uppercase">
            {{ t('studio.printMethod') }}
          </p>
          <div class="space-y-1.5">
            <button
              v-for="printing in product.printings"
              :key="printing.id"
              type="button"
              class="flex w-full items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-[10px] transition-colors"
              :class="
                printingIds.includes(printing.id)
                  ? 'border-ink bg-ink text-paper'
                  : 'border-line bg-cream text-ink-soft hover:border-ink/30'
              "
              :aria-pressed="printingIds.includes(printing.id)"
              @click="emit('toggle-printing', printing.id)"
            >
              <span
                class="grid size-3.5 shrink-0 place-items-center rounded border"
                :class="
                  printingIds.includes(printing.id)
                    ? 'border-paper bg-paper text-ink'
                    : 'border-ink/25 text-transparent'
                "
              >
                <Check class="size-2.5" aria-hidden="true" />
              </span>
              <span class="min-w-0 flex-1 truncate font-semibold">{{ printing.name }}</span>
              <span class="shrink-0 text-[9px]">{{
                printing.price > 0 ? `+${formatMoney(printing.price, Currency.USD)}` : ''
              }}</span>
            </button>
          </div>
        </div>

        <div class="flex items-center justify-between">
          <p class="text-[11px] font-bold tracking-[0.1em] text-ink uppercase">
            {{ t('studio.quantity') }}
          </p>
          <QuantityStepper
            :model-value="quantity"
            :max="20"
            compact
            @update:model-value="emit('change-quantity', $event)"
          />
        </div>

        <div v-if="product.packages?.length" class="flex flex-wrap gap-1.5">
          <button
            v-for="pkg in product.packages"
            :key="pkg.id"
            type="button"
            class="rounded-full border px-2.5 py-1 text-[9px] font-semibold transition-colors"
            :class="
              quantity === pkg.quantity
                ? 'border-ink bg-ink text-paper'
                : 'border-line bg-cream text-ink-soft hover:border-ink/30'
            "
            @click="emit('change-quantity', pkg.quantity)"
          >
            {{ t('studio.packageBundle', { count: pkg.quantity }) }} ·
            {{ formatMoney(pkg.totalPrice, Currency.USD) }}
          </button>
        </div>

        <div v-if="product.quantityTiers?.length" class="flex flex-wrap gap-1.5">
          <span
            v-for="tier in product.quantityTiers"
            :key="tier.minQuantity"
            class="rounded-full bg-lime/40 px-2.5 py-1 text-[9px] font-semibold text-ink"
          >
            {{
              t('studio.quantityTiers', {
                count: tier.minQuantity,
                percent: tier.discountPercent,
              })
            }}
          </span>
        </div>

        <div class="rounded-2xl bg-paper p-4">
          <div class="flex items-center justify-between text-xs">
            <span class="text-ink-muted">{{ t('studio.unitPrice') }}</span>
            <span class="font-semibold text-ink">{{ formatMoney(unitPrice, Currency.USD) }}</span>
          </div>
          <div v-if="designPrice > 0" class="mt-1.5 flex items-center justify-between text-xs">
            <span class="text-ink-muted">{{ t('studio.designExtras') }}</span>
            <span class="font-semibold text-ink">{{ formatMoney(designPrice, Currency.USD) }}</span>
          </div>
          <div class="mt-2 flex items-center justify-between border-t border-line pt-2">
            <span class="text-xs font-semibold text-ink">{{ t('studio.total') }}</span>
            <span class="font-display text-xl font-semibold text-ink">
              {{ formatMoney((unitPrice + designPrice) * quantity, Currency.USD) }}
            </span>
          </div>
        </div>

        <Button block size="lg" @click="emit('add-to-cart')">{{ t('studio.addDesign') }}</Button>
        <p class="text-center text-[10px] text-ink-muted">
          {{ t('studio.savedWithOrder') }}
        </p>
      </div>

      <!-- 模板 -->
      <div v-else-if="tool === 'templates'" class="p-5">
        <div class="relative">
          <input
            v-model="templateSearch"
            type="search"
            :placeholder="t('studio.searchTemplates')"
            class="h-9 w-full rounded-full border border-line bg-paper px-3.5 text-xs text-ink placeholder:text-ink-muted focus:border-ink/40 focus:outline-none"
          />
        </div>
        <div class="mt-3 flex gap-1">
          <button
            v-for="mode in ['append', 'replace'] as const"
            :key="mode"
            type="button"
            class="rounded-full px-3 py-1.5 text-[10px] font-semibold"
            :class="
              templateMode === mode ? 'bg-ink text-paper' : 'border border-line text-ink-soft'
            "
            @click="templateMode = mode"
          >
            {{ mode === 'append' ? t('studio.templateAppend') : t('studio.templateReplace') }}
          </button>
        </div>
        <div class="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            class="shrink-0 rounded-full px-2.5 py-1.5 text-[10px] font-semibold"
            :class="
              templateCategory === 'all' ? 'bg-ink text-paper' : 'border border-line text-ink-soft'
            "
            @click="templateCategory = 'all'"
          >
            {{ t('common.all') }}
          </button>
          <button
            v-for="category in templateCategories"
            :key="category.id"
            type="button"
            class="shrink-0 rounded-full px-2.5 py-1.5 text-[10px] font-semibold"
            :class="
              templateCategory === category.id
                ? 'bg-ink text-paper'
                : 'border border-line text-ink-soft'
            "
            @click="templateCategory = category.id"
          >
            {{ labels.categoryName(category) }}
          </button>
        </div>

        <div class="mt-4 grid grid-cols-2 gap-3">
          <button
            v-for="template in filteredTemplates"
            :key="template.id"
            type="button"
            class="group text-left"
            @click="emit('apply-template', template, templateMode)"
          >
            <TemplatePreview
              :template="template"
              :cliparts="cliparts"
              class="aspect-square w-full transition-transform group-hover:-translate-y-0.5"
            />
            <div class="mt-1.5 flex items-center justify-between gap-1">
              <span class="truncate text-[11px] font-semibold text-ink">{{ template.name }}</span>
              <span v-if="template.price > 0" class="text-[10px] font-semibold text-brand-600">
                +{{ formatMoney(template.price, Currency.USD) }}
              </span>
            </div>
          </button>
        </div>
        <p v-if="!filteredTemplates.length" class="mt-6 text-center text-xs text-ink-muted">
          {{ t('studio.noTemplates') }}
        </p>
      </div>

      <!-- 文字 -->
      <div v-else-if="tool === 'text'" class="space-y-3 p-5">
        <button
          type="button"
          class="w-full rounded-2xl border border-line bg-paper p-4 text-left transition-colors hover:border-ink/30"
          @click="emit('add-text', 'heading')"
        >
          <span class="font-poster text-2xl tracking-wide text-ink">{{
            t('studio.bigHeadline')
          }}</span>
          <span class="mt-1 block text-[10px] text-ink-muted">{{
            t('studio.bigHeadlineSample')
          }}</span>
        </button>
        <button
          type="button"
          class="w-full rounded-2xl border border-line bg-paper p-4 text-left transition-colors hover:border-ink/30"
          @click="emit('add-text', 'subheading')"
        >
          <span class="font-['Bebas_Neue'] text-xl tracking-[0.12em] text-ink">{{
            t('studio.subheading')
          }}</span>
          <span class="mt-1 block text-[10px] text-ink-muted">{{
            t('studio.subheadingSample')
          }}</span>
        </button>
        <button
          type="button"
          class="w-full rounded-2xl border border-line bg-paper p-4 text-left transition-colors hover:border-ink/30"
          @click="emit('add-text', 'body')"
        >
          <span class="font-sans text-sm text-ink">{{ t('studio.bodySample') }}</span>
          <span class="mt-1 block text-[10px] text-ink-muted">{{
            t('studio.bodySampleMeta')
          }}</span>
        </button>
        <button
          type="button"
          class="w-full rounded-2xl border border-line bg-paper p-4 text-left transition-colors hover:border-ink/30"
          @click="emit('add-text', 'script')"
        >
          <span class="font-['Caveat'] text-2xl text-brand-500">{{
            t('studio.scriptSample')
          }}</span>
          <span class="mt-1 block text-[10px] text-ink-muted">{{
            t('studio.scriptSampleMeta')
          }}</span>
        </button>

        <div class="rounded-2xl border border-line bg-paper p-4">
          <p class="text-[11px] font-semibold text-ink">{{ t('studio.textEffects') }}</p>
          <p class="mt-1 text-[10px] leading-relaxed text-ink-muted">
            {{ t('studio.textEffectsBody') }}
          </p>
          <div class="mt-3 grid grid-cols-3 gap-1.5">
            <button
              type="button"
              class="rounded-lg border border-line px-2 py-2 text-[10px] font-semibold text-ink-soft transition-colors hover:border-ink/30 hover:text-ink"
              @click="emit('add-text', 'heading', TextEffect.Curved)"
            >
              {{ t('studio.curvedText') }}
            </button>
            <button
              type="button"
              class="rounded-lg border border-line px-2 py-2 text-[10px] font-semibold text-ink-soft transition-colors hover:border-ink/30 hover:text-ink"
              @click="emit('add-text', 'heading', TextEffect.Bridge)"
            >
              {{ t('studio.bridgeText') }}
            </button>
            <button
              type="button"
              class="rounded-lg border border-line px-2 py-2 text-[10px] font-semibold text-ink-soft transition-colors hover:border-ink/30 hover:text-ink"
              @click="emit('add-text', 'heading', TextEffect.Oblique)"
            >
              {{ t('studio.obliqueText') }}
            </button>
          </div>
        </div>

        <div class="rounded-2xl border border-line bg-paper p-4">
          <p class="flex items-center gap-2 text-[11px] font-semibold text-ink">
            <QrCode class="size-3.5 text-brand-500" aria-hidden="true" />
            {{ t('studio.qrCode') }}
          </p>
          <p class="mt-1 text-[10px] leading-relaxed text-ink-muted">
            {{ t('studio.qrCodeBody') }}
          </p>
          <div class="mt-2 flex gap-2">
            <Input
              v-model="qrText"
              :placeholder="t('studio.qrCodePlaceholder')"
              class="h-9 text-xs"
              @keydown.enter.prevent="addQrCode"
            />
            <Button size="sm" variant="outline" :disabled="!qrText.trim()" @click="addQrCode">
              {{ t('studio.addQrCode') }}
            </Button>
          </div>
        </div>

        <div class="rounded-2xl bg-lime/30 p-4">
          <p class="text-[11px] font-semibold text-ink">{{ t('studio.textTipTitle') }}</p>
          <p class="mt-1 text-[10px] leading-relaxed text-ink/70">
            {{ t('studio.textTipBody') }}
          </p>
        </div>
      </div>

      <!-- 图片 -->
      <div v-else-if="tool === 'images'" class="p-5">
        <label
          class="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-ink/25 bg-paper px-4 py-8 text-center transition-colors hover:border-ink/50 hover:bg-paper-deep"
        >
          <span class="grid size-11 place-items-center rounded-full bg-ink text-paper">
            <Upload class="size-5" aria-hidden="true" />
          </span>
          <span class="mt-3 text-xs font-semibold text-ink">{{ t('studio.uploadArtwork') }}</span>
          <span class="mt-1 text-[10px] text-ink-muted">{{ t('studio.uploadFormats') }}</span>
          <input type="file" accept="image/*" class="hidden" @change="addFile" />
        </label>

        <div class="mt-4 rounded-2xl border border-line bg-paper p-3">
          <p class="text-[10px] font-bold tracking-[0.1em] text-ink-muted uppercase">
            {{ t('studio.imageFromUrl') }}
          </p>
          <div class="mt-2 flex gap-2">
            <Input
              v-model="imageUrl"
              type="url"
              :placeholder="t('studio.imageUrlPlaceholder')"
              class="h-9 text-xs"
              @keydown.enter.prevent="addImageUrl"
            />
            <Button size="sm" variant="outline" @click="addImageUrl">
              {{ t('studio.addImage') }}
            </Button>
          </div>
        </div>

        <div v-if="uploaded.length" class="mt-4">
          <p class="text-[10px] font-bold tracking-[0.1em] text-ink-muted uppercase">
            {{ t('studio.recentUploads') }}
          </p>
          <div class="mt-2 grid grid-cols-3 gap-2">
            <div
              v-for="(src, index) in uploaded"
              :key="index"
              class="overflow-hidden rounded-xl border border-line bg-[#efe9df]"
            >
              <img :src="src" alt="" class="aspect-square w-full object-cover" />
            </div>
          </div>
        </div>

        <div class="mt-4 rounded-2xl bg-paper p-4">
          <p class="text-[11px] font-semibold text-ink">{{ t('studio.artworkTips') }}</p>
          <ul class="mt-2 space-y-1.5 text-[10px] leading-relaxed text-ink-muted">
            <li>{{ t('studio.tipTransparent') }}</li>
            <li>{{ t('studio.tipDpi') }}</li>
            <li>{{ t('studio.tipSvg') }}</li>
          </ul>
        </div>
      </div>

      <!-- 手绘 -->
      <div v-else-if="tool === 'drawing'" class="space-y-4 p-5">
        <div class="rounded-2xl border border-line bg-paper p-4">
          <p class="flex items-center gap-2 text-[11px] font-semibold text-ink">
            <Pencil class="size-3.5 text-brand-500" aria-hidden="true" />
            {{ t('studio.freeDrawing') }}
          </p>
          <p class="mt-1.5 text-[10px] leading-relaxed text-ink-muted">
            {{ t('studio.freeDrawingBody') }}
          </p>
          <Button
            block
            class="mt-3"
            :variant="drawingMode ? 'lime' : 'primary'"
            @click="emit('toggle-drawing')"
          >
            {{ drawingMode ? t('studio.stopDrawing') : t('studio.startDrawing') }}
          </Button>
        </div>

        <div>
          <div class="flex items-center justify-between">
            <p class="text-[10px] font-bold tracking-[0.1em] text-ink uppercase">
              {{ t('studio.brushSize') }}
            </p>
            <span class="text-[10px] font-semibold text-ink-muted">{{ brushWidth }} px</span>
          </div>
          <Slider
            class="mt-2"
            :model-value="brushWidth"
            :min="1"
            :max="80"
            :step="1"
            :label="t('studio.brushSize')"
            @update:model-value="updateBrush({ width: $event })"
          />
        </div>

        <div>
          <p class="text-[10px] font-bold tracking-[0.1em] text-ink uppercase">
            {{ t('studio.brushColor') }}
          </p>
          <div class="mt-2 flex flex-wrap items-center gap-2">
            <button
              v-for="color in brushPalette"
              :key="color"
              type="button"
              class="size-8 rounded-full border-2"
              :class="
                brushColor === color ? 'border-ink' : 'border-transparent hover:border-ink/20'
              "
              :style="{ backgroundColor: color }"
              :aria-label="color"
              @click="updateBrush({ color })"
            />
            <input
              type="color"
              :value="brushColor"
              class="size-8 cursor-pointer rounded-full border border-line bg-transparent p-0.5"
              :aria-label="t('studio.brushColor')"
              @input="updateBrush({ color: ($event.target as HTMLInputElement).value })"
            />
            <span class="text-[10px] text-ink-muted">{{ brushColor }}</span>
          </div>
        </div>

        <p class="rounded-2xl bg-lime/30 p-3 text-[10px] leading-relaxed text-ink/70">
          {{ t('studio.freeDrawingTip') }}
        </p>
      </div>

      <!-- 贴纸图形 -->
      <div v-else-if="tool === 'cliparts'" class="p-5">
        <div class="relative">
          <input
            v-model="clipartSearch"
            type="search"
            :placeholder="t('studio.searchCliparts')"
            class="h-9 w-full rounded-full border border-line bg-paper px-3.5 text-xs text-ink placeholder:text-ink-muted focus:border-ink/40 focus:outline-none"
          />
        </div>
        <div class="mt-3 flex gap-1">
          <button
            v-for="mode in ['append', 'replace'] as const"
            :key="mode"
            type="button"
            class="rounded-full px-3 py-1.5 text-[10px] font-semibold"
            :class="
              templateMode === mode ? 'bg-ink text-paper' : 'border border-line text-ink-soft'
            "
            @click="templateMode = mode"
          >
            {{ mode === 'append' ? t('studio.templateAppend') : t('studio.templateReplace') }}
          </button>
        </div>
        <div class="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            class="shrink-0 rounded-full px-2.5 py-1.5 text-[10px] font-semibold"
            :class="
              clipartCategory === 'all' ? 'bg-ink text-paper' : 'border border-line text-ink-soft'
            "
            @click="clipartCategory = 'all'"
          >
            {{ t('common.all') }}
          </button>
          <button
            v-for="category in templateCategories"
            :key="category.id"
            type="button"
            class="shrink-0 rounded-full px-2.5 py-1.5 text-[10px] font-semibold"
            :class="
              clipartCategory === category.id
                ? 'bg-ink text-paper'
                : 'border border-line text-ink-soft'
            "
            @click="clipartCategory = category.id"
          >
            {{ labels.categoryName(category) }}
          </button>
        </div>

        <div class="mt-4 grid grid-cols-3 gap-2">
          <button
            v-for="clipart in filteredCliparts"
            :key="clipart.id"
            type="button"
            class="group flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-line bg-paper p-2 transition-colors hover:border-ink/40 hover:bg-paper-deep"
            :title="clipart.name"
            @click="emit('add-clipart', clipart)"
          >
            <ClipartGlyph
              :clipart="clipart"
              class="size-9 text-ink transition-transform group-hover:scale-110"
            />
            <span class="w-full truncate text-center text-[8px] font-semibold text-ink-muted">{{
              clipart.name
            }}</span>
          </button>
        </div>
        <p v-if="!filteredCliparts.length" class="mt-6 text-center text-xs text-ink-muted">
          {{ t('studio.noCliparts') }}
        </p>
      </div>

      <!-- 形状 -->
      <div v-else-if="tool === 'shapes'" class="p-5">
        <p class="text-[10px] leading-relaxed text-ink-muted">
          {{ t('studio.shapeTip') }}
        </p>
        <div class="mt-4 grid grid-cols-2 gap-2.5">
          <button
            v-for="shape in shapeOptions"
            :key="shape.kind"
            type="button"
            class="flex flex-col items-center justify-center gap-2 rounded-2xl border border-line bg-paper px-3 py-6 transition-colors hover:border-ink/30 hover:bg-paper-deep"
            @click="emit('add-shape', shape.kind)"
          >
            <component :is="shape.icon" class="size-8 text-ink" aria-hidden="true" />
            <span class="text-[10px] font-semibold text-ink">{{ shape.label }}</span>
          </button>
        </div>
      </div>

      <!-- 图层 -->
      <div v-else-if="tool === 'layers'" class="p-4">
        <div v-if="!layers.length" class="py-10 text-center">
          <Layers class="mx-auto size-8 text-ink/20" aria-hidden="true" />
          <p class="mt-3 text-xs font-semibold text-ink">{{ t('studio.noLayers') }}</p>
          <p class="mt-1 text-[10px] text-ink-muted">{{ t('studio.noLayersBody') }}</p>
        </div>
        <ul v-else class="space-y-1">
          <li
            v-for="layer in layers"
            :key="layer.id"
            class="group flex items-center gap-2 rounded-xl px-2 py-2 transition-colors"
            :class="selectedLayerId === layer.id ? 'bg-paper-deep' : 'hover:bg-paper'"
          >
            <div class="flex min-w-0 flex-1 items-center gap-2">
              <button
                v-if="editingLayerId !== layer.id"
                type="button"
                class="flex min-w-0 flex-1 items-center gap-2 text-left"
                @click="emit('select-layer', layer.id)"
              >
                <component
                  :is="layerIcon(layer.kind)"
                  class="size-3.5 shrink-0 text-ink-muted"
                  aria-hidden="true"
                />
                <span class="truncate text-[11px] font-medium text-ink">{{ layer.name }}</span>
              </button>
              <template v-else>
                <component
                  :is="layerIcon(layer.kind)"
                  class="size-3.5 shrink-0 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  :ref="setRenameInput"
                  v-model="layerNameDraft"
                  type="text"
                  class="min-w-0 flex-1 rounded border border-ink/30 bg-cream px-1.5 py-0.5 text-[11px] text-ink focus:border-ink focus:outline-none"
                  @keydown.enter.prevent="commitRename"
                  @keydown.esc.prevent="cancelRename"
                  @blur="commitRename"
                />
              </template>
              <button
                type="button"
                class="grid size-6 shrink-0 place-items-center rounded text-ink-muted opacity-100 hover:bg-ink/5 hover:text-ink sm:opacity-0 sm:group-hover:opacity-100"
                :aria-label="t('studio.renameLayer')"
                @click="startRename(layer.id, layer.name)"
              >
                <Pencil class="size-3" aria-hidden="true" />
              </button>
            </div>
            <div class="flex shrink-0 items-center">
              <button
                type="button"
                class="grid size-6 place-items-center rounded text-ink-muted hover:bg-ink/5 hover:text-ink"
                :aria-label="layer.visible ? t('studio.hideLayer') : t('studio.showLayer')"
                @click="emit('toggle-visibility', layer.id)"
              >
                <Eye v-if="layer.visible" class="size-3" aria-hidden="true" />
                <EyeOff v-else class="size-3" aria-hidden="true" />
              </button>
              <button
                type="button"
                class="grid size-6 place-items-center rounded text-ink-muted hover:bg-ink/5 hover:text-ink"
                :aria-label="layer.locked ? t('studio.unlockLayer') : t('studio.lockLayer')"
                @click="emit('toggle-lock', layer.id)"
              >
                <Unlock v-if="layer.locked" class="size-3" aria-hidden="true" />
                <Lock v-else class="size-3" aria-hidden="true" />
              </button>
              <button
                type="button"
                class="grid size-6 place-items-center rounded text-ink-muted hover:bg-ink/5 hover:text-ink"
                :aria-label="t('studio.moveUp')"
                @click="emit('move-layer', layer.id, 'up')"
              >
                <ArrowUp class="size-3" aria-hidden="true" />
              </button>
              <button
                type="button"
                class="grid size-6 place-items-center rounded text-ink-muted hover:bg-ink/5 hover:text-ink"
                :aria-label="t('studio.moveDown')"
                @click="emit('move-layer', layer.id, 'down')"
              >
                <ArrowDown class="size-3" aria-hidden="true" />
              </button>
              <button
                type="button"
                class="grid size-6 place-items-center rounded text-ink-muted hover:bg-red-50 hover:text-red-600"
                :aria-label="t('studio.deleteLayer')"
                @click="emit('delete-layer', layer.id)"
              >
                <span class="text-sm leading-none">×</span>
              </button>
            </div>
          </li>
        </ul>
        <p class="mt-3 px-2 text-[9px] leading-relaxed text-ink-muted">
          {{ t('studio.layersTip') }}
        </p>
      </div>
    </div>
  </div>
</template>
