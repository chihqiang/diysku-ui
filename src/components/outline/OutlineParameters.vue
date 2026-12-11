<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import Input from '@/components/ui/Input.vue'
import Slider from '@/components/ui/Slider.vue'
import Switch from '@/components/ui/Switch.vue'
import type { OutlineOptions } from '@/utils/image-outline'
import type { OutlineHoleState } from './types'

const options = defineModel<OutlineOptions>('options', { required: true })
const holeState = defineModel<OutlineHoleState>('holeState', { required: true })
defineProps<{ busy: boolean }>()

const { t } = useI18n()
const palette = ['#ff00ff', '#191713', '#ff4d00', '#d9f24f', '#2f4b7c', '#ffffff']
</script>

<template>
  <aside class="min-w-0 xl:sticky xl:top-24 xl:max-h-[calc(100vh-8rem)] xl:overflow-y-auto xl:pr-1">
    <div class="rounded-2xl border border-line bg-paper p-4">
      <div class="flex items-center justify-between gap-2">
        <p class="text-[11px] font-bold tracking-[0.1em] text-ink uppercase">
          {{ t('outlinePage.parameters') }}
        </p>
        <span v-if="busy" class="text-[10px] text-ink-muted">{{ t('outlinePage.updating') }}</span>
      </div>

      <div class="mt-4 space-y-3">
        <div>
          <div class="flex items-center justify-between">
            <label class="text-[10px] font-bold tracking-[0.1em] text-ink-muted uppercase">{{
              t('outlinePage.lineWidth')
            }}</label>
            <span class="text-[10px] text-ink-muted">{{ options.lineWidth }} px</span>
          </div>
          <Slider v-model="options.lineWidth" :min="1" :max="12" :step="0.5" class="mt-2" />
        </div>
        <div>
          <div class="flex items-center justify-between">
            <label class="text-[10px] font-bold tracking-[0.1em] text-ink-muted uppercase">{{
              t('outlinePage.outerWidth')
            }}</label>
            <span class="text-[10px] text-ink-muted">{{ options.outerWidth }} px</span>
          </div>
          <Slider v-model="options.outerWidth" :min="0" :max="24" :step="1" class="mt-2" />
        </div>
        <div>
          <div class="flex items-center justify-between">
            <label class="text-[10px] font-bold tracking-[0.1em] text-ink-muted uppercase">{{
              t('outlinePage.detail')
            }}</label>
            <span class="text-[10px] text-ink-muted">{{
              options.simplifyTolerance.toFixed(1)
            }}</span>
          </div>
          <Slider
            v-model="options.simplifyTolerance"
            :min="0.2"
            :max="5"
            :step="0.1"
            class="mt-2"
          />
        </div>
        <div>
          <div class="flex items-center justify-between">
            <label class="text-[10px] font-bold tracking-[0.1em] text-ink-muted uppercase">{{
              t('outlinePage.smoothness')
            }}</label>
            <span class="text-[10px] text-ink-muted"
              >{{ Math.round(options.smoothness * 100) }}%</span
            >
          </div>
          <Slider v-model="options.smoothness" :min="0" :max="1" :step="0.05" class="mt-2" />
        </div>
      </div>

      <div class="mt-4 border-t border-line pt-3">
        <p class="text-[10px] font-bold tracking-[0.1em] text-ink uppercase">
          {{ t('outlinePage.rotation') }}
        </p>
        <div class="mt-2 flex items-center justify-between rounded-lg bg-cream px-2 py-1.5">
          <span class="text-[10px] text-ink-muted">{{ t('outlinePage.autoRotate') }}</span>
          <Switch
            v-model="options.autoRotate"
            :disabled="!holeState.enabled"
            :label="t('outlinePage.autoRotate')"
          />
        </div>
        <div :class="options.autoRotate ? 'pointer-events-none opacity-40' : ''">
          <Slider v-model="options.rotation" :min="-180" :max="180" :step="1" class="mt-2" />
        </div>
        <p v-if="options.autoRotate" class="mt-1 text-[9px] leading-relaxed text-ink-muted">
          {{ t('outlinePage.autoRotateHint') }}
        </p>

        <div class="mt-3 rounded-xl border border-line bg-cream p-2.5">
          <div class="flex items-center justify-between">
            <span class="text-[10px] font-bold tracking-[0.1em] text-ink uppercase">{{
              t('outlinePage.hole')
            }}</span>
            <Switch v-model="holeState.enabled" :label="t('outlinePage.hole')" />
          </div>
          <template v-if="holeState.enabled">
            <div class="mt-2 flex items-center justify-between">
              <span class="text-[10px] text-ink-muted">{{ t('outlinePage.holeX') }}</span>
              <span class="text-[10px] text-ink-muted">{{ holeState.x }}%</span>
            </div>
            <Slider v-model="holeState.x" :min="0" :max="100" :step="1" class="mt-1" />
            <div class="mt-1 flex items-center justify-between">
              <span class="text-[10px] text-ink-muted">{{ t('outlinePage.holeY') }}</span>
              <span class="text-[10px] text-ink-muted">{{ holeState.y }}%</span>
            </div>
            <Slider v-model="holeState.y" :min="0" :max="100" :step="1" class="mt-1" />
            <div class="mt-1 flex items-center justify-between">
              <span class="text-[10px] text-ink-muted">{{ t('outlinePage.holeRadius') }}</span>
              <span class="text-[10px] text-ink-muted">{{ holeState.radius }}%</span>
            </div>
            <Slider v-model="holeState.radius" :min="2" :max="35" :step="1" class="mt-1" />
          </template>
        </div>
      </div>

      <div class="mt-4 border-t border-line pt-3">
        <p class="text-[10px] font-bold tracking-[0.1em] text-ink uppercase">
          {{ t('outlinePage.output') }}
        </p>
        <div class="mt-2 space-y-2">
          <div class="flex items-center justify-between rounded-lg bg-cream px-2 py-1.5">
            <span class="text-[10px] text-ink-muted">{{ t('outlinePage.preserveSize') }}</span>
            <Switch v-model="options.preserveOriginalSize" :label="t('outlinePage.preserveSize')" />
          </div>
          <p class="text-[9px] leading-relaxed text-ink-muted">{{ t('outlinePage.sizeHint') }}</p>
          <div class="flex items-center justify-between rounded-lg bg-cream px-2 py-1.5">
            <span class="text-[10px] text-ink-muted">{{ t('outlinePage.trim') }}</span>
            <Switch v-model="options.trim" :label="t('outlinePage.trim')" />
          </div>
          <div class="flex items-center justify-between rounded-lg bg-cream px-2 py-1.5">
            <span class="text-[10px] text-ink-muted">{{ t('outlinePage.allSubjects') }}</span>
            <Switch v-model="options.allSubjects" :label="t('outlinePage.allSubjects')" />
          </div>
        </div>
      </div>

      <div class="mt-4 border-t border-line pt-3">
        <p class="text-[10px] font-bold tracking-[0.1em] text-ink uppercase">
          {{ t('outlinePage.color') }}
        </p>
        <div class="mt-2 flex flex-wrap items-center gap-2">
          <input
            v-model="options.color"
            type="color"
            class="size-8 cursor-pointer rounded-lg border border-line bg-transparent p-0.5"
          />
          <button
            v-for="color in palette"
            :key="color"
            type="button"
            class="size-6 rounded-full border border-line"
            :class="
              options.color === color ? 'ring-2 ring-ink ring-offset-2 ring-offset-paper' : ''
            "
            :style="{ backgroundColor: color }"
            :aria-label="color"
            @click="options.color = color"
          />
        </div>
        <label class="mt-3 block text-[10px] font-bold tracking-[0.1em] text-ink-muted uppercase">{{
          t('outlinePage.threshold')
        }}</label>
        <div class="mt-2 flex items-center gap-2">
          <Input v-model="options.threshold" type="number" min="1" max="254" class="h-8 text-xs" />
          <span class="text-[10px] text-ink-muted">alpha</span>
        </div>
      </div>
    </div>
  </aside>
</template>
