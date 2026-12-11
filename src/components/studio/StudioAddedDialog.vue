<script setup lang="ts">
import { ArrowRight, Check } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'

import Modal from '@/components/ui/Modal.vue'
import { Button } from '@/components/ui/button'
import { Currency } from '@/types'
import { formatMoney } from '@/utils/money'

defineProps<{
  open: boolean
  summary: { name: string; total: number; thumbnail: string }
  quantity: number
  hasTemplate: boolean
}>()
const emit = defineEmits<{
  'update:open': [value: boolean]
  keepDesigning: []
  viewBag: []
}>()
const { t } = useI18n()
</script>

<template>
  <Modal
    :open="open"
    :title="t('studio.addedTitle')"
    :description="t('studio.addedBody')"
    @update:open="emit('update:open', $event)"
  >
    <div class="flex items-center gap-4 rounded-2xl border border-line bg-paper p-3">
      <img
        :src="summary.thumbnail"
        :alt="t('home.imageAlt')"
        class="size-20 rounded-xl border border-line bg-[#efe9df] object-cover"
      />
      <div class="min-w-0 flex-1">
        <p class="truncate text-sm font-semibold text-ink">{{ summary.name }}</p>
        <p class="mt-0.5 text-[11px] text-ink-muted">
          {{
            t('studio.addedMeta', {
              count: quantity,
              design: hasTemplate ? t('studio.templateIncluded') : t('studio.customDesign'),
            })
          }}
        </p>
        <p class="mt-1 text-sm font-semibold text-ink">
          {{ formatMoney(summary.total, Currency.USD) }}
        </p>
      </div>
      <span class="grid size-8 shrink-0 place-items-center rounded-full bg-lime">
        <Check class="size-4 text-ink" aria-hidden="true" />
      </span>
    </div>

    <div class="mt-5 flex flex-col gap-2 sm:flex-row">
      <Button variant="outline" block @click="emit('keepDesigning')">{{
        t('studio.keepDesigning')
      }}</Button>
      <Button block @click="emit('viewBag')">
        {{ t('common.viewBag') }}
        <ArrowRight class="size-4" aria-hidden="true" />
      </Button>
    </div>
  </Modal>
</template>
