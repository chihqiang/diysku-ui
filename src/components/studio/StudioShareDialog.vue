/** 设计分享对话框组件。 */
<script setup lang="ts">
import { Check, Copy, Link2, Share2 } from 'lucide-vue-next'
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import { Button } from '@/components/ui/button'
import Input from '@/components/ui/Input.vue'
import Label from '@/components/ui/Label.vue'
import Modal from '@/components/ui/Modal.vue'

const open = defineModel<boolean>('open', { default: false })
const props = defineProps<{
  title: string
  link: string
  busy: boolean
}>()
const emit = defineEmits<{
  'update:title': [title: string]
  create: []
  copy: []
}>()
const { t } = useI18n()
const copied = ref(false)

/**
 * 分享弹窗打开时重置复制状态。
 */
watch(open, (value) => {
  if (value) copied.value = false
})

/**
 * 分享链接变化时重置复制状态。
 */
watch(
  () => props.link,
  () => {
    copied.value = false
  },
)

/**
 * 复制分享链接到剪贴板。
 */
function copyLink(): void {
  emit('copy')
  copied.value = true
}
</script>

<template>
  <Modal v-model:open="open" :title="t('studio.shareTitle')" :description="t('studio.shareBody')">
    <div class="space-y-4">
      <div v-if="!link" class="space-y-1.5">
        <Label for="share-title">{{ t('studio.shareName') }}</Label>
        <Input
          id="share-title"
          :model-value="title"
          :placeholder="t('studio.shareNamePlaceholder')"
          @update:model-value="emit('update:title', String($event))"
        />
        <p class="text-[10px] leading-relaxed text-ink-muted">{{ t('studio.shareHint') }}</p>
      </div>

      <template v-else>
        <div class="rounded-2xl border border-line bg-paper p-4">
          <p class="flex items-center gap-2 text-xs font-semibold text-ink">
            <Check class="size-4 text-emerald-600" aria-hidden="true" />
            {{ t('studio.shareReady') }}
          </p>
          <div class="mt-3 flex gap-2">
            <Input :model-value="link" readonly class="text-[10px]" />
            <Button variant="outline" size="sm" class="shrink-0" @click="copyLink">
              <Check v-if="copied" class="size-3.5 text-emerald-600" aria-hidden="true" />
              <Copy v-else class="size-3.5" aria-hidden="true" />
              {{ copied ? t('studio.shareCopied') : t('studio.shareCopy') }}
            </Button>
          </div>
        </div>
        <p class="text-[10px] leading-relaxed text-ink-muted">{{ t('studio.shareLocalHint') }}</p>
      </template>

      <div class="flex justify-end gap-2 border-t border-line pt-4">
        <Button variant="ghost" @click="open = false">{{ t('common.close') }}</Button>
        <Button v-if="!link" :loading="busy" @click="emit('create')">
          <Link2 class="size-4" aria-hidden="true" />
          {{ t('studio.shareCreate') }}
        </Button>
        <Button v-else @click="copyLink">
          <Share2 class="size-4" aria-hidden="true" />
          {{ t('studio.shareCopy') }}
        </Button>
      </div>
    </div>
  </Modal>
</template>
