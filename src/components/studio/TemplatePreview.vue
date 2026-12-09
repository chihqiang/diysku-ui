/** 设计模板预览组件。 */
<script setup lang="ts">
import { computed } from 'vue'

import type { Clipart, DesignTemplate } from '@/types'
import { ShapeKind } from '@/types'
import ClipartGlyph from '@/components/studio/ClipartGlyph.vue'
import { cn } from '@/utils/cn'

const props = withDefaults(
  defineProps<{
    template: DesignTemplate
    cliparts?: Clipart[]
    class?: string
    showLabel?: boolean
  }>(),
  { class: '', showLabel: false },
)

/** 按纵向位置排序后的文本层。 */
const sortedText = computed(() => [...props.template.textLayers].sort((a, b) => a.y - b.y))

/**
 * 按标识符查找贴纸图形。
 */
function resolveClipart(id: string): Clipart | undefined {
  return props.cliparts?.find((clipart) => clipart.id === id)
}

/**
 * 生成形状图层的样式对象。
 */
function shapeStyle(layer: DesignTemplate['shapeLayers'][number]): Record<string, string> {
  const style: Record<string, string> = {
    left: `${layer.x * 100}%`,
    top: `${layer.y * 100}%`,
    width: `${layer.width * 100}%`,
    height: `${layer.height * 100}%`,
    backgroundColor: layer.fill,
    opacity: String(layer.opacity ?? 1),
    transform: 'translate(-50%, 0)',
  }
  if (layer.kind === ShapeKind.Circle) style.borderRadius = '999px'
  if (layer.kind === ShapeKind.Triangle) {
    style.clipPath = 'polygon(50% 0%, 100% 100%, 0% 100%)'
  }
  if (layer.kind === ShapeKind.Star) {
    style.clipPath =
      'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)'
  }
  return style
}
</script>

<template>
  <div
    :class="cn('relative overflow-hidden rounded-2xl bg-paper', props.class)"
    :style="{ background: props.template.preview.background, containerType: 'inline-size' }"
    role="img"
    :aria-label="`${props.template.name} template preview`"
  >
    <div
      v-for="(layer, index) in props.template.shapeLayers"
      :key="`shape-${index}`"
      class="absolute"
      :style="shapeStyle(layer)"
    />

    <template v-for="(layer, index) in props.template.clipartLayers ?? []" :key="`clip-${index}`">
      <ClipartGlyph
        v-if="resolveClipart(layer.clipartId)"
        :clipart="resolveClipart(layer.clipartId)!"
        :fill="layer.fill"
        class="absolute h-auto"
        :style="{
          left: `${layer.x * 100}%`,
          top: `${layer.y * 100}%`,
          width: `${layer.scale * 100}%`,
          transform: 'translate(-50%, 0)',
        }"
      />
      <div
        v-else
        class="absolute rounded-full opacity-90"
        :style="{
          left: `${layer.x * 100}%`,
          top: `${layer.y * 100}%`,
          width: `${layer.scale * 100}%`,
          height: `${layer.scale * 100}%`,
          backgroundColor: layer.fill,
          transform: 'translate(-50%, 0)',
        }"
      />
    </template>

    <div
      v-for="(layer, index) in sortedText"
      :key="`text-${index}`"
      class="absolute leading-none"
      :style="{
        left: `${layer.x * 100}%`,
        top: `${layer.y * 100}%`,
        width: `${layer.width * 100}%`,
        transform: 'translate(-50%, 0)',
        color: layer.fill,
        fontFamily: layer.fontFamily,
        fontSize: `${layer.fontSize * 100}cqw`,
        textAlign: layer.align ?? 'center',
        letterSpacing: layer.letterSpacing ? `${layer.letterSpacing / 1000}em` : 'normal',
        fontWeight: 500,
      }"
    >
      {{ layer.text }}
    </div>

    <div
      v-if="props.showLabel"
      class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/50 to-transparent p-3 pt-8"
    >
      <p class="text-[10px] font-bold tracking-[0.14em] text-white uppercase">
        {{ props.template.name }}
      </p>
    </div>
  </div>
</template>
