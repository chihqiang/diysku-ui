<script setup lang="ts">
import { reactive, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import Input from '@/components/ui/Input.vue'
import Modal from '@/components/ui/Modal.vue'
import Textarea from '@/components/ui/Textarea.vue'
import { Button } from '@/components/ui/button'

const props = defineProps<{
  open: boolean
  submitting: boolean
  defaultName: string
  defaultEmail: string
}>()
const emit = defineEmits<{
  'update:open': [value: boolean]
  submit: [payload: { name: string; email: string; notes: string }]
}>()
const { t } = useI18n()
const form = reactive({ name: '', email: '', notes: '' })

watch(
  () => props.open,
  (open) => {
    if (!open) return
    form.name = props.defaultName
    form.email = props.defaultEmail
    form.notes = ''
  },
)

function submit(): void {
  if (!form.name.trim() || !form.email.trim()) return
  emit('submit', { name: form.name.trim(), email: form.email.trim(), notes: form.notes.trim() })
}
</script>

<template>
  <Modal
    :open="open"
    :title="t('outlinePage.requestTitle')"
    :description="t('outlinePage.requestBody')"
    @update:open="emit('update:open', $event)"
  >
    <div class="space-y-3">
      <div>
        <label
          class="mb-1.5 block text-[10px] font-bold tracking-[0.1em] text-ink-muted uppercase"
          >{{ t('outlinePage.requestName') }}</label
        >
        <Input v-model="form.name" :placeholder="t('outlinePage.requestName')" />
      </div>
      <div>
        <label
          class="mb-1.5 block text-[10px] font-bold tracking-[0.1em] text-ink-muted uppercase"
          >{{ t('outlinePage.requestEmail') }}</label
        >
        <Input v-model="form.email" type="email" :placeholder="t('outlinePage.requestEmail')" />
      </div>
      <div>
        <label
          class="mb-1.5 block text-[10px] font-bold tracking-[0.1em] text-ink-muted uppercase"
          >{{ t('outlinePage.requestNotes') }}</label
        >
        <Textarea v-model="form.notes" :rows="4" :placeholder="t('outlinePage.requestNotesHint')" />
      </div>
      <p class="rounded-xl bg-lime/30 px-3 py-2 text-[10px] leading-relaxed text-ink/70">
        {{ t('outlinePage.requestQuoteNote') }}
      </p>
      <div class="flex justify-end gap-2 border-t border-line pt-3">
        <Button variant="ghost" @click="emit('update:open', false)">{{
          t('common.cancel')
        }}</Button>
        <Button
          variant="primary"
          :loading="submitting"
          :disabled="!form.name.trim() || !form.email.trim()"
          @click="submit"
        >
          {{ t('outlinePage.requestSubmit') }}
        </Button>
      </div>
    </div>
  </Modal>
</template>
