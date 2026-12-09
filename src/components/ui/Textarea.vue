/** 多行文本输入框组件。 */
<script setup lang="ts">
import { cn } from '@/utils/cn'

defineOptions({ inheritAttrs: false })

const model = defineModel<string>({ default: '' })
const props = withDefaults(
  defineProps<{
    rows?: number
    invalid?: boolean
    class?: string
  }>(),
  { rows: 4, invalid: false },
)
</script>

<template>
  <textarea
    v-model="model"
    :rows="props.rows"
    :aria-invalid="props.invalid || undefined"
    :class="
      cn(
        'w-full resize-y rounded-xl border border-line bg-cream px-4 py-3 text-sm text-ink transition-colors placeholder:text-ink-muted/70 focus:border-ink/40 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60',
        props.invalid && 'border-red-400 focus:border-red-500',
        props.class,
      )
    "
    v-bind="$attrs"
  />
</template>
