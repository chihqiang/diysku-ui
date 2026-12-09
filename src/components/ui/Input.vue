/** 文本输入框组件。 */
<script setup lang="ts">
import { cn } from '@/utils/cn'

defineOptions({ inheritAttrs: false })

const model = defineModel<string | number>({ default: '' })
const props = withDefaults(
  defineProps<{
    type?: string
    invalid?: boolean
    class?: string
  }>(),
  { type: 'text', invalid: false },
)
</script>

<template>
  <input
    v-model="model"
    :type="props.type"
    :aria-invalid="props.invalid || undefined"
    :class="
      cn(
        'h-11 w-full rounded-xl border border-line bg-cream px-4 text-sm text-ink transition-colors placeholder:text-ink-muted/70 focus:border-ink/40 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60',
        props.invalid && 'border-red-400 focus:border-red-500',
        props.class,
      )
    "
    v-bind="$attrs"
  />
</template>
