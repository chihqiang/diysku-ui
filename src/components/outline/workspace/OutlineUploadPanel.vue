<script setup lang="ts">
import { ImagePlus, Sparkles, Upload } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'

defineProps<{ busy: boolean }>()
const emit = defineEmits<{ pick: [] }>()
const { t } = useI18n()
</script>

<template>
  <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
    <button
      type="button"
      class="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-dashed border-ink/25 bg-paper px-6 text-center transition-colors hover:border-ink/50 hover:bg-paper-deep"
      :disabled="busy"
      @click="emit('pick')"
    >
      <span class="grid size-14 place-items-center rounded-full bg-ink text-paper">
        <Upload class="size-6" aria-hidden="true" />
      </span>
      <span class="mt-4 text-sm font-semibold text-ink">{{ t('outlinePage.upload') }}</span>
      <span class="mt-1 max-w-sm text-[11px] leading-relaxed text-ink-muted">
        {{ t('outlinePage.uploadBody') }}
      </span>
    </button>

    <div class="space-y-3">
      <div class="rounded-2xl bg-lime/30 p-4">
        <p class="flex items-center gap-2 text-[11px] font-semibold text-ink">
          <Sparkles class="size-3.5" aria-hidden="true" />
          {{ t('outlinePage.tipTitle') }}
        </p>
        <p class="mt-1 text-[10px] leading-relaxed text-ink/70">{{ t('outlinePage.tipBody') }}</p>
      </div>
      <div class="rounded-2xl border border-line bg-paper p-4">
        <p class="flex items-center gap-2 text-[11px] font-semibold text-ink">
          <ImagePlus class="size-3.5 text-brand-500" aria-hidden="true" />
          OpenCV.js · PNG / WebP · Alpha
        </p>
        <p class="mt-1 text-[10px] leading-relaxed text-ink-muted">
          {{ t('outlinePage.footnote') }}
        </p>
      </div>
    </div>
  </div>
</template>
