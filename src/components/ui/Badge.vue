/** 通用徽标组件。 */
<script setup lang="ts">
import { cn } from '@/utils/cn'

type Tone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'lime' | 'outline' | 'dark'

const props = withDefaults(defineProps<{ tone?: Tone; class?: string }>(), {
  tone: 'neutral',
})

const tones: Record<Tone, string> = {
  neutral: 'bg-ink/5 text-ink-soft',
  brand: 'bg-brand-50 text-brand-700',
  success: 'bg-emerald-50 text-emerald-700',
  warning: 'bg-amber-50 text-amber-700',
  danger: 'bg-red-50 text-red-700',
  lime: 'bg-lime/50 text-ink',
  outline: 'border border-line text-ink-soft',
  dark: 'bg-ink text-paper',
}
</script>

<template>
  <span
    :class="
      cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold tracking-[0.12em] uppercase',
        tones[props.tone],
        props.class,
      )
    "
  >
    <slot />
  </span>
</template>
