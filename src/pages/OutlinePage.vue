<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import ImageOutlinePanel from '@/components/outline/ImageOutlinePanel.vue'

const { t } = useI18n()

const steps = [
  { title: 'outlinePage.stepOneTitle', body: 'outlinePage.stepOneBody' },
  { title: 'outlinePage.stepTwoTitle', body: 'outlinePage.stepTwoBody' },
  { title: 'outlinePage.stepThreeTitle', body: 'outlinePage.stepThreeBody' },
]
</script>

<template>
  <section class="page-shell py-8 sm:py-12">
    <div class="flex flex-wrap items-end justify-between gap-6">
      <div class="max-w-2xl">
        <p class="eyebrow">{{ t('outlinePage.eyebrow') }}</p>
        <h1 class="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
          {{ t('outlinePage.title') }}
        </h1>
        <p class="mt-4 text-sm leading-relaxed text-ink-muted">{{ t('outlinePage.intro') }}</p>
      </div>
      <div class="flex flex-wrap gap-2 text-[10px] font-semibold text-ink-soft">
        <span class="rounded-full border border-line bg-paper px-3 py-1.5">OpenCV.js</span>
        <span class="rounded-full border border-line bg-paper px-3 py-1.5">Local only</span>
        <span class="rounded-full border border-line bg-paper px-3 py-1.5">SVG / PNG / ZIP</span>
      </div>
    </div>

    <div
      class="mt-6 overflow-hidden rounded-3xl border border-line bg-cream shadow-[0_24px_80px_-40px_rgba(25,23,19,0.35)]"
    >
      <ImageOutlinePanel />
    </div>

    <div class="mt-6 grid gap-3 sm:grid-cols-3">
      <div
        v-for="(step, index) in steps"
        :key="step.title"
        class="rounded-2xl border border-line bg-paper p-4"
      >
        <p class="flex items-center gap-2 text-[11px] font-semibold text-ink">
          <span
            class="grid size-6 place-items-center rounded-full bg-ink text-[9px] font-bold text-paper"
            >{{ index + 1 }}</span
          >
          {{ t(step.title) }}
        </p>
        <p class="mt-1.5 text-[10px] leading-relaxed text-ink-muted">{{ t(step.body) }}</p>
      </div>
    </div>

    <div class="mt-4 rounded-2xl bg-lime/30 px-4 py-3">
      <p class="text-[11px] font-semibold text-ink">{{ t('outlinePage.privacyTitle') }}</p>
      <p class="mt-0.5 text-[10px] leading-relaxed text-ink/70">
        {{ t('outlinePage.privacyBody') }}
      </p>
    </div>
  </section>
</template>
