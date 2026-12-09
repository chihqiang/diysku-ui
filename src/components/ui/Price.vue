/** 价格展示组件。 */
<script setup lang="ts">
import { computed } from 'vue'

import { Currency } from '@/types'
import { cn } from '@/utils/cn'
import { formatMoney } from '@/utils/money'

const props = withDefaults(
  defineProps<{
    amount: number
    compareAt?: number
    currency?: Currency
    size?: 'sm' | 'md' | 'lg' | 'xl'
    class?: string
  }>(),
  { compareAt: undefined, currency: Currency.USD, size: 'md' },
)

/** 价格文本的字号样式类。 */
const priceClass = computed(() => {
  switch (props.size) {
    case 'sm':
      return 'text-sm font-semibold'
    case 'lg':
      return 'text-2xl font-semibold tracking-tight'
    case 'xl':
      return 'text-4xl font-semibold tracking-tight'
    default:
      return 'text-base font-semibold'
  }
})
</script>

<template>
  <span :class="cn('inline-flex items-baseline gap-2', props.class)">
    <span :class="priceClass">{{ formatMoney(amount, currency) }}</span>
    <span v-if="compareAt && compareAt > amount" class="text-xs text-ink-muted line-through">{{
      formatMoney(compareAt, currency)
    }}</span>
  </span>
</template>
