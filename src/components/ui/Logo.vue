/** 品牌标识组件。 */
<script setup lang="ts">
import { RouterLink } from 'vue-router'

import { cn } from '@/utils/cn'

withDefaults(defineProps<{ to?: string; size?: 'sm' | 'md' | 'lg'; theme?: 'light' | 'dark' }>(), {
  to: '/',
  size: 'md',
  theme: 'light',
})
</script>

<template>
  <RouterLink
    :to="to"
    class="group inline-flex items-center gap-2.5"
    aria-label="DIYSKU Studio home"
  >
    <span
      :class="
        cn(
          'grid place-items-center rounded-xl bg-brand-500 font-poster leading-none text-white transition-transform group-hover:-rotate-6',
          size === 'sm' ? 'size-8 text-lg' : size === 'lg' ? 'size-12 text-2xl' : 'size-10 text-xl',
        )
      "
      aria-hidden="true"
    >
      D
    </span>
    <span class="flex flex-col leading-none">
      <span
        :class="
          cn(
            'font-poster tracking-[0.06em] uppercase',
            theme === 'dark' ? 'text-paper' : 'text-ink',
            size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl',
          )
        "
      >
        DIYSKU
      </span>
      <span
        :class="
          cn(
            'mt-1 text-[8px] font-bold tracking-[0.32em] uppercase',
            theme === 'dark' ? 'text-paper/60' : 'text-ink-muted',
          )
        "
      >
        Studio
      </span>
    </span>
  </RouterLink>
</template>
