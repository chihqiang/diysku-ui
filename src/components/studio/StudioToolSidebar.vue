<script setup lang="ts">
import { Menu } from 'lucide-vue-next'
import type { Component } from 'vue'
import { useI18n } from 'vue-i18n'

import StudioToolPanel from '@/components/studio/StudioToolPanel.vue'
import type {
  Category,
  Clipart,
  DesignLayerSummary,
  DesignTemplate,
  Product,
  ShapeKind,
  StudioTool,
  TextEffect,
} from '@/types'

defineProps<{
  open: boolean
  tools: { tool: StudioTool; label: string; icon: Component }[]
  activeTool: StudioTool
  product: Product
  products: Product[]
  templates: DesignTemplate[]
  cliparts: Clipart[]
  categories: Category[]
  layers: DesignLayerSummary[]
  optionSelection: Record<string, string>
  printingIds: string[]
  quantity: number
  unitPrice: number
  templatePrice: number
  selectedLayerId: string | null
  variantSku: string
  variantUnavailable: boolean
  drawingMode: boolean
  brushColor: string
  brushWidth: number
}>()
const emit = defineEmits<{
  'select-tool': [tool: StudioTool]
  close: []
  'add-text': [preset: 'heading' | 'subheading' | 'body' | 'script', effect?: TextEffect]
  'add-image': [src: string]
  'add-qr': [text: string]
  'add-clipart': [clipart: Clipart, fill?: string]
  'add-shape': [kind: ShapeKind]
  'apply-template': [template: DesignTemplate, mode: 'append' | 'replace']
  'select-layer': [id: string]
  'toggle-visibility': [id: string]
  'toggle-lock': [id: string]
  'move-layer': [id: string, direction: 'up' | 'down']
  'rename-layer': [id: string, name: string]
  'delete-layer': [id: string]
  'change-option': [optionId: string, valueId: string]
  'change-product': [slug: string]
  'toggle-printing': [id: string]
  'change-quantity': [value: number]
  'add-to-cart': []
  'toggle-drawing': []
  'change-brush': [options: { color: string; width: number }]
}>()
const { t } = useI18n()

function addText(preset: 'heading' | 'subheading' | 'body' | 'script', effect?: TextEffect): void {
  emit('add-text', preset, effect)
}
function addClipart(clipart: Clipart, fill?: string): void {
  emit('add-clipart', clipart, fill)
}
function applyTemplate(template: DesignTemplate, mode: 'append' | 'replace'): void {
  emit('apply-template', template, mode)
}
function moveLayer(id: string, direction: 'up' | 'down'): void {
  emit('move-layer', id, direction)
}
function renameLayer(id: string, name: string): void {
  emit('rename-layer', id, name)
}
function changeOption(optionId: string, valueId: string): void {
  emit('change-option', optionId, valueId)
}
</script>

<template>
  <aside
    class="absolute inset-y-0 left-0 z-40 flex w-[344px] max-w-[92vw] shrink-0 border-r border-line bg-cream transition-transform duration-300 lg:static lg:z-auto lg:translate-x-0"
    :class="open ? 'translate-x-0' : '-translate-x-full'"
  >
    <nav class="flex w-[76px] shrink-0 flex-col border-r border-line bg-paper/60 py-3">
      <button
        v-for="tool in tools"
        :key="tool.tool"
        type="button"
        class="relative flex flex-col items-center gap-1 px-1 py-3 text-[8px] font-bold tracking-[0.02em] text-ink-muted transition-colors"
        :class="activeTool === tool.tool ? 'text-ink' : 'hover:text-ink'"
        @click="emit('select-tool', tool.tool)"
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
          @click="emit('close')"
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
        :products="products"
        :templates="templates"
        :cliparts="cliparts"
        :categories="categories"
        :layers="layers"
        :selection="optionSelection"
        :printing-ids="printingIds"
        :quantity="quantity"
        :unit-price="unitPrice"
        :design-price="templatePrice"
        :selected-layer-id="selectedLayerId"
        :variant-sku="variantSku"
        :variant-available="!variantUnavailable"
        :drawing-mode="drawingMode"
        :brush-color="brushColor"
        :brush-width="brushWidth"
        @add-text="addText"
        @add-image="emit('add-image', $event)"
        @add-qr="emit('add-qr', $event)"
        @add-clipart="addClipart"
        @add-shape="emit('add-shape', $event)"
        @apply-template="applyTemplate"
        @select-layer="emit('select-layer', $event)"
        @toggle-visibility="emit('toggle-visibility', $event)"
        @toggle-lock="emit('toggle-lock', $event)"
        @move-layer="moveLayer"
        @rename-layer="renameLayer"
        @delete-layer="emit('delete-layer', $event)"
        @change-option="changeOption"
        @change-product="emit('change-product', $event)"
        @toggle-printing="emit('toggle-printing', $event)"
        @change-quantity="emit('change-quantity', $event)"
        @add-to-cart="emit('add-to-cart')"
        @toggle-drawing="emit('toggle-drawing')"
        @change-brush="emit('change-brush', $event)"
        @close-panel="emit('close')"
      />
    </div>
  </aside>
</template>
