/** 下拉选择组件。 */
<script setup lang="ts">
import { Check, ChevronDown } from 'lucide-vue-next'
import {
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectPortal,
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectViewport,
} from 'reka-ui'

import type { SelectOption } from '@/types'
import { cn } from '@/utils/cn'

const model = defineModel<string>()
const props = withDefaults(
  defineProps<{
    options: SelectOption[]
    placeholder?: string
    disabled?: boolean
    class?: string
    id?: string
  }>(),
  { placeholder: 'Select an option', disabled: false },
)
</script>

<template>
  <SelectRoot v-model="model" :disabled="props.disabled">
    <SelectTrigger
      :id="props.id"
      :class="
        cn(
          'flex h-11 w-full items-center justify-between gap-3 rounded-xl border border-line bg-cream px-4 text-left text-sm text-ink transition-colors hover:border-ink/25 focus:border-ink/40 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 data-[placeholder]:text-ink-muted',
          props.class,
        )
      "
    >
      <SelectValue :placeholder="props.placeholder" />
      <ChevronDown class="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
    </SelectTrigger>
    <SelectPortal>
      <SelectContent
        position="popper"
        :side-offset="6"
        class="z-[80] max-h-72 min-w-[var(--reka-select-trigger-width)] overflow-hidden rounded-2xl border border-line bg-cream p-1.5 shadow-lift data-[state=open]:animate-fade-in"
      >
        <SelectViewport class="studio-scroll max-h-64 overflow-y-auto">
          <SelectItem
            v-for="option in props.options"
            :key="option.value"
            :value="option.value"
            :disabled="option.disabled"
            class="relative flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm text-ink outline-none select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-40 data-[highlighted]:bg-paper-deep"
          >
            <SelectItemText>{{ option.label }}</SelectItemText>
            <SelectItemIndicator>
              <Check class="size-4 text-brand-500" aria-hidden="true" />
            </SelectItemIndicator>
          </SelectItem>
        </SelectViewport>
      </SelectContent>
    </SelectPortal>
  </SelectRoot>
</template>
