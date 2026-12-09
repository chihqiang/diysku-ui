/** 工作室帮助对话框组件。 */
<script setup lang="ts">
import { Command, Keyboard, Lightbulb } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'

import Modal from '@/components/ui/Modal.vue'

const open = defineModel<boolean>('open', { default: false })
const { t } = useI18n()

const shortcuts = [
  { keys: '⌘ / Ctrl + Z', label: 'studio.helpUndo' },
  { keys: '⇧ + ⌘ / Ctrl + Z', label: 'studio.helpRedo' },
  { keys: '⌘ / Ctrl + D', label: 'studio.helpDuplicate' },
  { keys: 'Delete / Backspace', label: 'studio.helpDelete' },
  { keys: '⌘ / Ctrl + A', label: 'studio.helpSelectAll' },
  { keys: '⌘ / Ctrl + G', label: 'studio.helpGroup' },
  { keys: '⇧ + ⌘ / Ctrl + G', label: 'studio.helpUngroup' },
  { keys: 'Esc', label: 'studio.helpEscape' },
]
</script>

<template>
  <Modal v-model:open="open" :title="t('studio.helpTitle')" :description="t('studio.helpBody')">
    <div class="space-y-5">
      <section>
        <h3 class="flex items-center gap-2 text-xs font-bold tracking-[0.08em] text-ink uppercase">
          <Keyboard class="size-4 text-brand-500" aria-hidden="true" />
          {{ t('studio.helpShortcuts') }}
        </h3>
        <dl class="mt-3 divide-y divide-line rounded-2xl border border-line bg-paper px-4">
          <div
            v-for="shortcut in shortcuts"
            :key="shortcut.label"
            class="flex items-center justify-between gap-4 py-2.5"
          >
            <dt class="text-[11px] text-ink-soft">{{ t(shortcut.label) }}</dt>
            <dd
              class="shrink-0 rounded-md border border-line bg-cream px-2 py-1 font-mono text-[10px] text-ink-muted"
            >
              {{ shortcut.keys }}
            </dd>
          </div>
        </dl>
      </section>

      <section>
        <h3 class="flex items-center gap-2 text-xs font-bold tracking-[0.08em] text-ink uppercase">
          <Lightbulb class="size-4 text-brand-500" aria-hidden="true" />
          {{ t('studio.helpTips') }}
        </h3>
        <ul class="mt-2 space-y-1.5 text-[11px] leading-relaxed text-ink-muted">
          <li>• {{ t('studio.helpTip1') }}</li>
          <li>• {{ t('studio.helpTip2') }}</li>
          <li>• {{ t('studio.helpTip3') }}</li>
        </ul>
      </section>

      <p class="flex items-center gap-1.5 border-t border-line pt-4 text-[10px] text-ink-muted">
        <Command class="size-3.5" aria-hidden="true" />
        {{ t('studio.helpFooter') }}
      </p>
    </div>
  </Modal>
</template>
