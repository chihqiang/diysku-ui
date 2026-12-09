/** 空状态占位组件。 */
<script setup lang="ts">
import { PackageOpen } from 'lucide-vue-next'

withDefaults(defineProps<{ title: string; description?: string }>(), { description: '' })
</script>

<template>
  <div class="flex flex-col items-center justify-center px-6 py-16 text-center">
    <div class="mb-5 grid size-16 place-items-center rounded-full bg-paper-deep text-ink-muted">
      <slot name="icon">
        <PackageOpen class="size-7" aria-hidden="true" />
      </slot>
    </div>
    <h3 class="font-display text-xl font-semibold text-ink">{{ title }}</h3>
    <p v-if="description" class="mt-2 max-w-sm text-sm leading-relaxed text-ink-muted">
      {{ description }}
    </p>
    <div v-if="$slots.action" class="mt-6">
      <slot name="action" />
    </div>
  </div>
</template>
