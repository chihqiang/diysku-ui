/** 开关组件。 */
<script setup lang="ts">
import { SwitchRoot, SwitchThumb } from 'reka-ui'

const model = defineModel<boolean>({ default: false })
defineProps<{ id?: string; disabled?: boolean; label?: string }>()
</script>

<template>
  <SwitchRoot
    :id="id"
    :aria-label="label || undefined"
    v-model="model"
    :disabled="disabled"
    class="relative h-6 w-11 shrink-0 rounded-full bg-ink/15 transition-colors data-[state=checked]:bg-brand-500"
  >
    <SwitchThumb
      class="block size-5 translate-x-0.5 rounded-full bg-cream shadow-sm transition-transform data-[state=checked]:translate-x-[22px]"
    />
  </SwitchRoot>
</template>
