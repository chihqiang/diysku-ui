<script setup lang="ts">
import { Loader2 } from 'lucide-vue-next'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

import type { OutlineResult } from '@/utils/image-outline'

const props = defineProps<{
  result: OutlineResult
  busy: boolean
  holeEnabled: boolean
  fileName: string
}>()
const emit = defineEmits<{
  'place-hole': [x: number, y: number]
  replace: []
}>()
const { t } = useI18n()
const previewImage = ref<HTMLImageElement | null>(null)

function placeHole(event: MouseEvent): void {
  const image = previewImage.value
  if (!image) return
  const rect = image.getBoundingClientRect()
  const aspect = props.result.width / props.result.height
  let drawWidth = rect.width
  let drawHeight = rect.width / aspect
  if (drawHeight > rect.height) {
    drawHeight = rect.height
    drawWidth = rect.height * aspect
  }
  const offsetX = (rect.width - drawWidth) / 2
  const offsetY = (rect.height - drawHeight) / 2
  const x = ((event.clientX - rect.left - offsetX) / drawWidth) * 100
  const y = ((event.clientY - rect.top - offsetY) / drawHeight) * 100
  if (x < 0 || x > 100 || y < 0 || y > 100) return
  emit('place-hole', Math.round(x), Math.round(y))
}
</script>

<template>
  <div class="min-w-0 space-y-4">
    <div class="relative overflow-hidden rounded-2xl border border-line bg-[#efe9df]">
      <div class="flex min-h-[420px] items-center justify-center p-4 sm:p-6">
        <img
          ref="previewImage"
          :src="result.previewUrl"
          :alt="t('outlinePage.preview')"
          class="max-h-[560px] max-w-full object-contain shadow-[0_18px_60px_-24px_rgba(25,23,19,0.5)]"
          :class="holeEnabled ? 'cursor-crosshair' : ''"
          @click="placeHole"
        />
      </div>
      <p
        v-if="holeEnabled"
        class="border-t border-line bg-cream px-3 py-2 text-center text-[10px] text-ink-muted"
      >
        {{ t('outlinePage.holeHint') }}
      </p>
      <div
        v-if="busy"
        class="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-paper/65 backdrop-blur-[1px]"
        role="status"
        aria-live="polite"
      >
        <Loader2 class="size-6 animate-spin text-brand-500" aria-hidden="true" />
        <span class="text-[11px] font-semibold text-ink">{{ t('outlinePage.updating') }}</span>
      </div>
    </div>

    <div
      class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-paper px-4 py-3"
    >
      <div class="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-ink-muted">
        <span>{{ fileName }}</span>
        <span>{{ t('outlinePage.size', { width: result.width, height: result.height }) }}</span>
        <span>{{ t('outlinePage.points', { count: result.points.length }) }}</span>
      </div>
      <button
        type="button"
        class="text-[10px] font-semibold text-ink underline"
        @click="emit('replace')"
      >
        {{ t('outlinePage.replace') }}
      </button>
    </div>
  </div>
</template>
