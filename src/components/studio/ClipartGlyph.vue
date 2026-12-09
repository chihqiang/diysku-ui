/** 贴纸图形展示组件。 */
<script setup lang="ts">
import type { Clipart } from '@/types'

withDefaults(defineProps<{ clipart: Clipart; fill?: string; class?: string }>(), {
  fill: 'currentColor',
})
</script>

<template>
  <svg
    :viewBox="`0 0 ${clipart.viewBox.width} ${clipart.viewBox.height}`"
    :class="$props.class"
    :fill="fill"
    aria-hidden="true"
  >
    <path
      v-for="(path, index) in clipart.paths"
      :key="index"
      :d="path.d"
      :fill-rule="path.fillRule ?? 'nonzero'"
    />
  </svg>
</template>
