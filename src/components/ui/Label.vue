/** 表单标签组件。 */
<script setup lang="ts">
import { Label } from 'reka-ui'

import { cn } from '@/utils/cn'

const props = defineProps<{ for?: string; class?: string; required?: boolean }>()
</script>

<template>
  <Label
    :for="props.for"
    :class="cn('flex items-center gap-1 text-xs font-semibold text-ink-soft', props.class)"
  >
    <slot />
    <span v-if="props.required" class="text-brand-500">*</span>
  </Label>
</template>
