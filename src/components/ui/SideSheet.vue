/** 侧边抽屉组件。 */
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
    side?: 'left' | 'right'
    class?: string
  }>(),
  { description: '', side: 'right' },
)
</script>

<template>
  <DialogRoot v-model:open="open">
    <DialogPortal>
      <DialogOverlay
        class="fixed inset-0 z-[70] bg-ink/40 backdrop-blur-[2px] data-[state=open]:animate-fade-in"
      />
      <DialogContent
        :class="
          cn(
            'fixed top-0 z-[71] flex h-dvh w-full max-w-md flex-col bg-paper shadow-lift focus:outline-none',
            props.side === 'right' ? 'right-0' : 'left-0',
            props.class,
          )
        "
      >
        <div class="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
          <div>
            <DialogTitle class="font-display text-2xl font-semibold text-ink">
              {{ props.title }}
            </DialogTitle>
            <DialogDescription v-if="props.description" class="mt-1 text-sm text-ink-muted">
              {{ props.description }}
            </DialogDescription>
            <DialogDescription v-else class="sr-only">{{ props.title }}</DialogDescription>
          </div>
          <DialogClose
            class="flex size-10 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-ink/5 hover:text-ink"
            :aria-label="t('common.closePanel')"
          >
            <X class="size-5" aria-hidden="true" />
          </DialogClose>
        </div>
        <div class="studio-scroll flex-1 overflow-y-auto">
          <slot />
        </div>
        <div v-if="$slots.footer" class="border-t border-line bg-cream/70 px-6 py-5">
          <slot name="footer" />
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
