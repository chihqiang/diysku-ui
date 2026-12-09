/** 分页控件组件。 */
<script setup lang="ts">
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { cn } from '@/utils/cn'

const props = defineProps<{ page: number; pageCount: number }>()
const emit = defineEmits<{ 'update:page': [page: number] }>()
const { t } = useI18n()

const pages = computed<(number | 'ellipsis')[]>(() => {
  const total = props.pageCount
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1)
  const current = props.page
  const result: (number | 'ellipsis')[] = [1]
  if (current > 3) result.push('ellipsis')
  for (let page = Math.max(2, current - 1); page <= Math.min(total - 1, current + 1); page += 1) {
    result.push(page)
  }
  if (current < total - 2) result.push('ellipsis')
  result.push(total)
  return result
})
</script>

<template>
  <nav class="flex items-center justify-center gap-1.5" :aria-label="t('common.pagination')">
    <button
      type="button"
      class="grid size-10 place-items-center rounded-full border border-line text-ink transition-colors hover:bg-ink/5 disabled:opacity-30"
      :disabled="page <= 1"
      :aria-label="t('products.previousPage')"
      @click="emit('update:page', page - 1)"
    >
      <ChevronLeft class="size-4" aria-hidden="true" />
    </button>

    <template v-for="(item, index) in pages" :key="`${item}-${index}`">
      <span v-if="item === 'ellipsis'" class="px-1 text-xs text-ink-muted">…</span>
      <button
        v-else
        type="button"
        :class="
          cn(
            'grid size-10 place-items-center rounded-full text-sm font-semibold transition-colors',
            item === page ? 'bg-ink text-paper' : 'text-ink-soft hover:bg-ink/5 hover:text-ink',
          )
        "
        :aria-current="item === page ? 'page' : undefined"
        @click="emit('update:page', item)"
      >
        {{ item }}
      </button>
    </template>

    <button
      type="button"
      class="grid size-10 place-items-center rounded-full border border-line text-ink transition-colors hover:bg-ink/5 disabled:opacity-30"
      :disabled="page >= pageCount"
      :aria-label="t('products.nextPage')"
      @click="emit('update:page', page + 1)"
    >
      <ChevronRight class="size-4" aria-hidden="true" />
    </button>
  </nav>
</template>
