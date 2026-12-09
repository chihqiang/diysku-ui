/** 数量步进器组件。 */
<script setup lang="ts">
import { Minus, Plus } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'

const model = defineModel<number>({ default: 1 })
const { t } = useI18n()
const props = withDefaults(defineProps<{ min?: number; max?: number; compact?: boolean }>(), {
  min: 1,
  max: 99,
  compact: false,
})

/**
 * 减少购买数量。
 */
function decrement(): void {
  model.value = Math.max(props.min, model.value - 1)
}

/**
 * 增加购买数量。
 */
function increment(): void {
  model.value = Math.min(props.max, model.value + 1)
}
</script>

<template>
  <div
    class="inline-flex items-center rounded-full border border-line bg-cream"
    :class="compact ? 'h-8' : 'h-11'"
  >
    <button
      type="button"
      class="grid h-full place-items-center rounded-l-full text-ink-muted transition-colors hover:bg-ink/5 hover:text-ink disabled:opacity-30"
      :class="compact ? 'w-8' : 'w-10'"
      :disabled="model <= min"
      :aria-label="t('common.decreaseQuantity')"
      @click="decrement"
    >
      <Minus :class="compact ? 'size-3' : 'size-4'" aria-hidden="true" />
    </button>
    <input
      v-model.number="model"
      type="number"
      :min="min"
      :max="max"
      class="w-8 appearance-none bg-transparent text-center text-sm font-semibold text-ink outline-none [&::-webkit-inner-spin-button]:appearance-none"
      :aria-label="t('common.quantity')"
    />
    <button
      type="button"
      class="grid h-full place-items-center rounded-r-full text-ink-muted transition-colors hover:bg-ink/5 hover:text-ink disabled:opacity-30"
      :class="compact ? 'w-8' : 'w-10'"
      :disabled="model >= max"
      :aria-label="t('common.increaseQuantity')"
      @click="increment"
    >
      <Plus :class="compact ? 'size-3' : 'size-4'" aria-hidden="true" />
    </button>
  </div>
</template>
