/** 星级评分组件。 */
<script setup lang="ts">
import { Star } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'

import { cn } from '@/utils/cn'

const { t } = useI18n()
const props = withDefaults(
  defineProps<{ rating: number; count?: number; size?: 'sm' | 'md'; class?: string }>(),
  { count: undefined, size: 'sm' },
)
</script>

<template>
  <span :class="cn('inline-flex items-center gap-1.5', props.class)">
    <span class="flex items-center gap-0.5" aria-hidden="true">
      <Star
        v-for="index in 5"
        :key="index"
        :class="[
          props.size === 'sm' ? 'size-3.5' : 'size-4',
          index <= Math.round(props.rating)
            ? 'fill-brand-500 text-brand-500'
            : 'fill-transparent text-ink/20',
        ]"
      />
    </span>
    <span class="text-xs font-semibold text-ink-soft">{{ props.rating.toFixed(1) }}</span>
    <span v-if="props.count !== undefined" class="text-xs text-ink-muted">({{ props.count }})</span>
    <span class="sr-only">{{ t('common.ratingSummary', { rating: props.rating }) }}</span>
  </span>
</template>
