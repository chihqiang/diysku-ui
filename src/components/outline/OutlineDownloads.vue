<script setup lang="ts">
import { Download, Send } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'

import { Button } from '@/components/ui/button'
import type { OutlineResult } from '@/utils/image-outline'
import type { OutlineDownloadKind } from './types'

defineProps<{ result: OutlineResult; busy: boolean }>()
const emit = defineEmits<{
  download: [kind: OutlineDownloadKind]
  request: []
  zip: []
}>()
const { t } = useI18n()
</script>

<template>
  <div class="rounded-2xl border border-line bg-paper p-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="text-[11px] font-bold tracking-[0.1em] text-ink uppercase">
        {{ t('outlinePage.downloads') }}
      </p>
      <div class="flex flex-wrap gap-2">
        <Button variant="lime" size="sm" :disabled="busy" @click="emit('request')">
          <Send class="size-3.5" aria-hidden="true" />
          {{ t('outlinePage.requestQuote') }}
        </Button>
        <Button variant="primary" size="sm" :disabled="busy" @click="emit('zip')">
          <Download class="size-3.5" aria-hidden="true" />
          {{ t('outlinePage.downloadZip') }}
        </Button>
      </div>
    </div>
    <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
      <Button variant="outline" size="sm" @click="emit('download', 'svg')">{{
        t('outlinePage.downloadSvg')
      }}</Button>
      <Button variant="outline" size="sm" @click="emit('download', 'mask')">{{
        t('outlinePage.downloadMask')
      }}</Button>
      <Button variant="outline" size="sm" @click="emit('download', 'final')">{{
        t('outlinePage.downloadFinal')
      }}</Button>
      <Button variant="outline" size="sm" @click="emit('download', 'inner')">{{
        t('outlinePage.downloadInner')
      }}</Button>
      <Button variant="outline" size="sm" @click="emit('download', 'flipped')">{{
        t('outlinePage.downloadFlipped')
      }}</Button>
      <template v-if="result.outerPath">
        <Button variant="outline" size="sm" @click="emit('download', 'outer')">{{
          t('outlinePage.downloadOuter')
        }}</Button>
        <Button variant="outline" size="sm" @click="emit('download', 'flippedOuter')">{{
          t('outlinePage.downloadFlippedOuter')
        }}</Button>
      </template>
    </div>
  </div>
</template>
