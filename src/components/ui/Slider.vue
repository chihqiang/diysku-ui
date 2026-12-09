/** 滑块输入组件。 */
<script setup lang="ts">
import { SliderRange, SliderRoot, SliderThumb, SliderTrack } from 'reka-ui'

const model = defineModel<number>({ default: 0 })
const props = withDefaults(
  defineProps<{ min?: number; max?: number; step?: number; label?: string }>(),
  { min: 0, max: 100, step: 1, label: '' },
)

/**
 * 接收滑块数值变化。
 */
function onUpdate(value: number[] | undefined): void {
  const next = value?.[0]
  if (typeof next === 'number') model.value = next
}
</script>

<template>
  <SliderRoot
    :model-value="[model]"
    :min="props.min"
    :max="props.max"
    :step="props.step"
    :aria-label="props.label || undefined"
    class="relative flex h-5 w-full touch-none items-center select-none"
    @update:model-value="onUpdate"
  >
    <SliderTrack class="relative h-1.5 grow overflow-hidden rounded-full bg-ink/10">
      <SliderRange class="absolute h-full bg-brand-500" />
    </SliderTrack>
    <SliderThumb
      :aria-label="props.label || undefined"
      class="block size-4 rounded-full border-2 border-brand-500 bg-cream shadow-sm transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
    />
  </SliderRoot>
</template>
