/** 通用按钮组件。 */
<script setup lang="ts">
import { LoaderCircle } from 'lucide-vue-next'
import { computed } from 'vue'

import { cn } from '@/utils/cn'
import { buttonVariants } from './button'

interface Props {
  variant?: 'primary' | 'dark' | 'outline' | 'subtle' | 'ghost' | 'lime' | 'cream' | 'link'
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'icon' | 'iconSm'
  type?: 'button' | 'submit' | 'reset'
  loading?: boolean
  disabled?: boolean
  block?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  type: 'button',
  loading: false,
  disabled: false,
  block: false,
})

/** 按钮的最终样式类名。 */
const classes = computed(() =>
  cn(buttonVariants({ variant: props.variant, size: props.size }), props.block && 'w-full'),
)
</script>

<template>
  <button :type="type" :class="classes" :disabled="disabled || loading">
    <LoaderCircle v-if="loading" class="size-4 animate-spin" aria-hidden="true" />
    <slot />
  </button>
</template>
