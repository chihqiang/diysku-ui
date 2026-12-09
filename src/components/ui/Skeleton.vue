/** 骨架屏占位组件。 */
<script setup lang="ts">
import { cn } from '@/utils/cn'

defineProps<{ class?: string }>()
</script>

<template>
  <div :class="cn('animate-pulse rounded-2xl bg-ink/[0.06]', $props.class)" />
</template>
