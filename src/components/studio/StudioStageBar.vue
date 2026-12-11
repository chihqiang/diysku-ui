<script setup lang="ts">
import { Maximize2, Menu, Minus, Plus, SlidersHorizontal, Sparkles } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'

import { useLabels } from '@/composables/useLabels'
import type { ProductStage } from '@/types'

defineProps<{
  stages: ProductStage[]
  activeStageId: string
  zoom: number
  hasSelection: boolean
  templateApplied: boolean
  objectCounts: Record<string, number>
}>()
const emit = defineEmits<{
  'switch-stage': [stageId: string]
  'zoom-in': []
  'zoom-out': []
  'zoom-fit': []
  'open-tools': []
  'open-properties': []
}>()
const { t } = useI18n()
const labels = useLabels()
</script>

<template>
  <div
    class="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-line bg-cream/85 px-3 backdrop-blur sm:px-4"
  >
    <div class="flex items-center gap-1">
      <button
        v-for="stage in stages"
        :key="stage.id"
        type="button"
        class="rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors"
        :class="activeStageId === stage.id ? 'bg-ink text-paper' : 'text-ink-soft hover:bg-ink/5'"
        @click="emit('switch-stage', stage.id)"
      >
        {{ labels.stageName(stage) }}
        <span
          v-if="objectCounts[stage.id]"
          class="ml-1 inline-block size-1.5 rounded-full bg-brand-500 align-middle"
        />
      </button>
    </div>

    <div class="hidden items-center gap-0.5 rounded-full bg-paper px-1 py-0.5 sm:flex">
      <button
        type="button"
        class="grid size-7 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink"
        :aria-label="t('studio.zoomOut')"
        @click="emit('zoom-out')"
      >
        <Minus class="size-3.5" aria-hidden="true" />
      </button>
      <span class="w-9 text-center text-[10px] font-semibold text-ink-muted"
        >{{ Math.round(zoom * 100) }}%</span
      >
      <button
        type="button"
        class="grid size-7 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink"
        :aria-label="t('studio.zoomIn')"
        @click="emit('zoom-in')"
      >
        <Plus class="size-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        class="grid size-7 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink"
        :aria-label="t('studio.zoomFit')"
        @click="emit('zoom-fit')"
      >
        <Maximize2 class="size-3" aria-hidden="true" />
      </button>
    </div>

    <div class="flex items-center gap-1">
      <button
        type="button"
        class="grid size-8 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink lg:hidden"
        :aria-label="t('studio.openTools')"
        @click="emit('open-tools')"
      >
        <Menu class="size-4" aria-hidden="true" />
      </button>
      <button
        v-if="hasSelection"
        type="button"
        class="inline-flex items-center gap-1.5 rounded-full bg-paper px-3 py-1.5 text-[10px] font-semibold text-ink hover:bg-paper-deep xl:hidden"
        @click="emit('open-properties')"
      >
        <SlidersHorizontal class="size-3" aria-hidden="true" />
        {{ t('studio.editLayer') }}
      </button>
      <span
        class="hidden items-center gap-1.5 rounded-full bg-paper px-2.5 py-1 text-[9px] font-semibold text-ink-muted sm:inline-flex"
      >
        <Sparkles class="size-3 text-brand-500" aria-hidden="true" />
        {{ templateApplied ? t('studio.templateApplied') : t('studio.printAreaCanvas') }}
      </span>
    </div>
  </div>
</template>
