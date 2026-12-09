/** 通用模态框组件。 */
<script setup lang="ts">
import { X } from 'lucide-vue-next'
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from 'reka-ui'

import { cn } from '@/utils/cn'
import { useI18n } from 'vue-i18n'

const open = defineModel<boolean>('open', { default: false })
const { t } = useI18n()
const props = withDefaults(
  defineProps<{
    title: string
    description?: string
    class?: string
    hideClose?: boolean
  }>(),
  { description: '', hideClose: false },
)
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogPortal>
      <DialogOverlay
        class="fixed inset-0 z-[70] bg-ink/45 backdrop-blur-[3px] data-[state=open]:animate-fade-in"
      />
      <DialogContent
        :class="
          cn(
            'fixed top-1/2 left-1/2 z-[71] max-h-[90vh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl border border-line bg-cream p-6 shadow-lift focus:outline-none sm:p-8',
            props.class,
          )
        "
      >
        <div class="pr-10">
          <DialogTitle class="font-display text-2xl leading-tight font-semibold text-ink">
            {{ props.title }}
          </DialogTitle>
          <DialogDescription v-if="props.description" class="mt-1.5 text-sm text-ink-muted">
            {{ props.description }}
          </DialogDescription>
          <DialogDescription v-else class="sr-only">{{ props.title }}</DialogDescription>
        </div>
        <DialogClose
          v-if="!props.hideClose"
          class="absolute top-5 right-5 flex size-9 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-ink/5 hover:text-ink"
          :aria-label="t('common.closeDialog')"
        >
          <X class="size-4" aria-hidden="true" />
        </DialogClose>
        <div class="mt-6">
          <slot />
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
