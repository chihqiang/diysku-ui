/** 复选框组件。 */
<script setup lang="ts">
import { CheckboxIndicator, CheckboxRoot } from 'reka-ui'

const model = defineModel<boolean>({ default: false })
defineProps<{ id?: string; disabled?: boolean }>()
</script>

<template>
  <CheckboxRoot
    :id="id"
    v-model="model"
    :disabled="disabled"
    class="flex size-5 shrink-0 items-center justify-center rounded-md border border-ink/20 bg-cream transition-colors data-[state=checked]:border-ink data-[state=checked]:bg-ink"
  >
    <CheckboxIndicator class="text-paper">
      <svg viewBox="0 0 16 16" class="size-3.5" fill="none" aria-hidden="true">
        <path
          d="M3 8.5 6.2 11.5 13 4.5"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </CheckboxIndicator>
  </CheckboxRoot>
</template>
