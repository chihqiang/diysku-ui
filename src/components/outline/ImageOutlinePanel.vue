<script setup lang="ts">
import { Download, ImagePlus, Loader2, Sparkles, Upload } from 'lucide-vue-next'
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import { Button } from '@/components/ui/button'
import Input from '@/components/ui/Input.vue'
import Slider from '@/components/ui/Slider.vue'
import Switch from '@/components/ui/Switch.vue'
import type { OutlineResult } from '@/utils/image-outline'
import {
  DEFAULT_OUTLINE_OPTIONS,
  createImageOutline,
  hasOutlineCache,
  downloadOutlineFile,
  downloadOutlineZip,
  type OutlineOptions,
} from '@/utils/image-outline'

const { t } = useI18n()

const options = reactive<OutlineOptions>({ ...DEFAULT_OUTLINE_OPTIONS })
const result = ref<OutlineResult | null>(null)
const fileName = ref('')
const busy = ref(false)
const error = ref('')
const input = ref<HTMLInputElement | null>(null)
const previewImage = ref<HTMLImageElement | null>(null)
const holeState = reactive({ enabled: false, x: 50, y: 50, radius: 12 })
const currentFile = ref<File | null>(null)
const requestId = ref(0)
const pendingRefresh = ref(false)

const palette = ['#ff00ff', '#191713', '#ff4d00', '#d9f24f', '#2f4b7c', '#ffffff']
const outputName = computed(() => fileName.value.replace(/\.[^.]+$/, '') || 'outline')

/**
 * 重新生成当前预览。
 */
async function processFile(file: File, showBusy = true): Promise<void> {
  const id = ++requestId.value
  if (showBusy) busy.value = true
  error.value = ''
  try {
    const next = await createImageOutline(file, {
      ...options,
      hole: holeState.enabled
        ? {
            x: holeState.x / 100,
            y: holeState.y / 100,
            radius: holeState.radius / 100,
          }
        : null,
    })
    if (id !== requestId.value) return
    result.value = next
    fileName.value = file.name
    currentFile.value = file
  } catch (caught) {
    if (id !== requestId.value) return
    result.value = null
    error.value =
      caught instanceof Error && caught.message === 'NO_ALPHA'
        ? t('outlinePage.noAlpha')
        : caught instanceof Error && caught.message === 'IMAGE_TOO_LARGE'
          ? t('outlinePage.tooLarge')
          : caught instanceof Error && /OpenCV/i.test(caught.message)
            ? t('outlinePage.engineError')
            : caught instanceof Error
              ? caught.message
              : t('outlinePage.error')
  } finally {
    if (id === requestId.value) {
      busy.value = false
      if (pendingRefresh.value) {
        pendingRefresh.value = false
        void scheduleRefresh()
      }
    }
  }
}

let refreshTimer: number | undefined

async function scheduleRefresh(): Promise<void> {
  if (!currentFile.value) return
  if (busy.value) {
    pendingRefresh.value = true
    return
  }
  await processFile(currentFile.value, !hasOutlineCache(currentFile.value, options))
  if (pendingRefresh.value) {
    pendingRefresh.value = false
    await scheduleRefresh()
  }
}

watch(
  [options, holeState],
  () => {
    if (!currentFile.value) return
    window.clearTimeout(refreshTimer)
    refreshTimer = window.setTimeout(() => {
      void scheduleRefresh()
    }, 300)
  },
  { deep: true },
)

/**
 * 处理本地透明图片。
 */
async function handleFile(event: Event): Promise<void> {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  target.value = ''
  if (!file) return
  if (!['image/png', 'image/webp'].includes(file.type)) {
    error.value = t('outlinePage.formatError')
    return
  }
  if (file.size > 20 * 1024 * 1024) {
    error.value = t('studio.fileTooLarge')
    return
  }
  currentFile.value = file
  await processFile(file, true)
}

function download(
  kind: 'svg' | 'mask' | 'final' | 'inner' | 'flipped' | 'outer' | 'flippedOuter',
): void {
  if (!result.value) return
  const svg =
    kind === 'svg'
      ? result.value.svg
      : kind === 'flipped'
        ? result.value.flippedSvg
        : kind === 'outer'
          ? result.value.outerSvg
          : kind === 'flippedOuter'
            ? result.value.flippedOuterSvg
            : ''
  if (svg) {
    downloadOutlineFile(
      new Blob([svg], { type: 'image/svg+xml' }),
      `${outputName.value}-${kind}.svg`,
    )
    return
  }
  const image =
    kind === 'mask'
      ? result.value.maskUrl
      : kind === 'inner'
        ? result.value.innerUrl
        : result.value.finalUrl
  downloadOutlineFile(image, `${outputName.value}-${kind}.png`)
}
async function downloadAll(): Promise<void> {
  if (!result.value) return
  await downloadOutlineZip(result.value, outputName.value)
}

function placeHole(event: MouseEvent): void {
  if (!holeState.enabled || !result.value || !currentFile.value) return
  const image = previewImage.value
  if (!image) return
  const rect = image.getBoundingClientRect()
  const aspect = result.value.width / result.value.height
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
  holeState.x = Math.round(x)
  holeState.y = Math.round(y)
}
</script>

<template>
  <div class="p-4 sm:p-6">
    <input
      ref="input"
      type="file"
      accept="image/png,image/webp"
      class="hidden"
      @change="handleFile"
    />

    <div v-if="result" class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p class="text-[9px] font-bold tracking-[0.18em] text-ink-muted uppercase">
          {{ t('outlinePage.workspace') }}
        </p>
        <h2 class="mt-1 font-display text-2xl font-semibold text-ink">{{ outputName }}</h2>
        <p class="mt-1 max-w-xl text-[11px] leading-relaxed text-ink-muted">{{ fileName }}</p>
      </div>
    </div>

    <div
      v-if="error"
      class="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[10px] leading-relaxed text-red-700"
    >
      {{ error }}
    </div>

    <div
      v-if="busy"
      class="mt-4 flex min-h-[420px] flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-paper text-xs text-ink-muted"
    >
      <Loader2 class="size-6 animate-spin text-brand-500" aria-hidden="true" />
      {{ t('outlinePage.processing') }}
    </div>

    <div v-else-if="!result" class="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <button
        type="button"
        class="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-dashed border-ink/25 bg-paper px-6 text-center transition-colors hover:border-ink/50 hover:bg-paper-deep"
        :disabled="busy"
        @click="input?.click()"
      >
        <span class="grid size-14 place-items-center rounded-full bg-ink text-paper">
          <Upload class="size-6" aria-hidden="true" />
        </span>
        <span class="mt-4 text-sm font-semibold text-ink">{{ t('outlinePage.upload') }}</span>
        <span class="mt-1 max-w-sm text-[11px] leading-relaxed text-ink-muted">{{
          t('outlinePage.uploadBody')
        }}</span>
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

    <div v-else class="mt-4 grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px] xl:items-start">
      <div class="min-w-0 space-y-4">
        <div class="relative overflow-hidden rounded-2xl border border-line bg-[#efe9df]">
          <div class="flex min-h-[420px] items-center justify-center p-4 sm:p-6">
            <img
              ref="previewImage"
              :src="result.previewUrl"
              :alt="t('outlinePage.preview')"
              class="max-h-[560px] max-w-full object-contain shadow-[0_18px_60px_-24px_rgba(25,23,19,0.5)]"
              :class="holeState.enabled ? 'cursor-crosshair' : ''"
              @click="placeHole"
            />
          </div>
          <div
            v-if="busy"
            class="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-paper/65 backdrop-blur-[1px]"
            role="status"
            aria-live="polite"
          >
            <Loader2 class="size-6 animate-spin text-brand-500" aria-hidden="true" />
            <span class="text-[11px] font-semibold text-ink">{{ t('outlinePage.updating') }}</span>
          </div>
          <p
            v-if="holeState.enabled"
            class="border-t border-line bg-cream px-3 py-2 text-center text-[10px] text-ink-muted"
          >
            {{ t('outlinePage.holeHint') }}
          </p>
        </div>

        <div
          class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-paper px-4 py-3"
        >
          <div class="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-ink-muted">
            <span>{{ t('outlinePage.size', { width: result.width, height: result.height }) }}</span>
            <span>{{ t('outlinePage.points', { count: result.points.length }) }}</span>
          </div>
          <button
            type="button"
            class="text-[10px] font-semibold text-ink underline"
            @click="input?.click()"
          >
            {{ t('outlinePage.replace') }}
          </button>
        </div>

        <div class="rounded-2xl border border-line bg-paper p-4">
          <div class="flex items-center justify-between gap-3">
            <p class="text-[11px] font-bold tracking-[0.1em] text-ink uppercase">
              {{ t('outlinePage.downloads') }}
            </p>
            <Button variant="primary" size="sm" :disabled="busy" @click="downloadAll">
              <Download class="size-3.5" aria-hidden="true" />
              {{ t('outlinePage.downloadZip') }}
            </Button>
          </div>
          <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Button variant="outline" size="sm" @click="download('svg')">{{
              t('outlinePage.downloadSvg')
            }}</Button>
            <Button variant="outline" size="sm" @click="download('mask')">{{
              t('outlinePage.downloadMask')
            }}</Button>
            <Button variant="outline" size="sm" @click="download('final')">{{
              t('outlinePage.downloadFinal')
            }}</Button>
            <Button variant="outline" size="sm" @click="download('inner')">{{
              t('outlinePage.downloadInner')
            }}</Button>
            <Button variant="outline" size="sm" @click="download('flipped')">{{
              t('outlinePage.downloadFlipped')
            }}</Button>
            <template v-if="result.outerPath">
              <Button variant="outline" size="sm" @click="download('outer')">{{
                t('outlinePage.downloadOuter')
              }}</Button>
              <Button variant="outline" size="sm" @click="download('flippedOuter')">{{
                t('outlinePage.downloadFlippedOuter')
              }}</Button>
            </template>
          </div>
        </div>
      </div>

      <aside
        class="min-w-0 xl:sticky xl:top-24 xl:max-h-[calc(100vh-8rem)] xl:overflow-y-auto xl:pr-1"
      >
        <div class="rounded-2xl border border-line bg-paper p-4">
          <div class="flex items-center justify-between gap-2">
            <p class="text-[11px] font-bold tracking-[0.1em] text-ink uppercase">
              {{ t('outlinePage.parameters') }}
            </p>
            <span v-if="busy" class="text-[10px] text-ink-muted">{{
              t('outlinePage.updating')
            }}</span>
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
                <Switch
                  v-model="options.preserveOriginalSize"
                  :label="t('outlinePage.preserveSize')"
                />
              </div>
              <p class="text-[9px] leading-relaxed text-ink-muted">
                {{ t('outlinePage.sizeHint') }}
              </p>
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
            <label
              class="mt-3 block text-[10px] font-bold tracking-[0.1em] text-ink-muted uppercase"
              >{{ t('outlinePage.threshold') }}</label
            >
            <div class="mt-2 flex items-center gap-2">
              <Input
                v-model="options.threshold"
                type="number"
                min="1"
                max="254"
                class="h-8 text-xs"
              />
              <span class="text-[10px] text-ink-muted">alpha</span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>
