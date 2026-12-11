<script setup lang="ts">
import { Loader2 } from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import OutlineDownloads from '@/components/outline/OutlineDownloads.vue'
import OutlineParameters from '@/components/outline/OutlineParameters.vue'
import OutlinePreview from '@/components/outline/OutlinePreview.vue'
import OutlineRequestDialog from '@/components/outline/OutlineRequestDialog.vue'
import OutlineUploadPanel from '@/components/outline/OutlineUploadPanel.vue'
import type { OutlineDownloadKind, OutlineHoleState } from '@/components/outline/types'
import { createOutlineRequest } from '@/services/outline-request.service'
import { useAuthStore } from '@/stores/auth'
import type { OutlineResult } from '@/utils/image-outline'
import {
  DEFAULT_OUTLINE_OPTIONS,
  createImageOutline,
  downloadOutlineFile,
  downloadOutlineZip,
  hasOutlineCache,
  type OutlineOptions,
} from '@/utils/image-outline'

const { t } = useI18n()
const router = useRouter()
const auth = useAuthStore()

const options = ref<OutlineOptions>({ ...DEFAULT_OUTLINE_OPTIONS })
const holeState = ref<OutlineHoleState>({ enabled: false, x: 50, y: 50, radius: 12 })
const result = ref<OutlineResult | null>(null)
const fileName = ref('')
const busy = ref(false)
const error = ref('')
const input = ref<HTMLInputElement | null>(null)
const currentFile = ref<File | null>(null)
const requestId = ref(0)
const pendingRefresh = ref(false)
const requestOpen = ref(false)
const submitting = ref(false)

const outputName = computed(() => fileName.value.replace(/\.[^.]+$/, '') || 'outline')

async function processFile(file: File, showBusy = true): Promise<void> {
  const id = ++requestId.value
  if (showBusy) busy.value = true
  error.value = ''
  try {
    const next = await createImageOutline(file, {
      ...options.value,
      hole: holeState.value.enabled
        ? {
            x: holeState.value.x / 100,
            y: holeState.value.y / 100,
            radius: holeState.value.radius / 100,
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
  await processFile(currentFile.value, !hasOutlineCache(currentFile.value, options.value))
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

function download(kind: OutlineDownloadKind): void {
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

function openRequest(): void {
  if (!auth.isAuthenticated) {
    void router.push({ name: 'login', query: { redirect: '/outline' } })
    return
  }
  requestOpen.value = true
}

function placeHole(x: number, y: number): void {
  if (!holeState.value.enabled) return
  holeState.value.x = x
  holeState.value.y = y
}

async function submitRequest(payload: {
  name: string
  email: string
  notes: string
}): Promise<void> {
  if (!result.value || !auth.user || submitting.value) return
  submitting.value = true
  try {
    const request = await createOutlineRequest({
      userId: auth.user.id,
      contactName: payload.name,
      contactEmail: payload.email,
      notes: payload.notes || undefined,
      sourceName: fileName.value,
      previewUrl: result.value.previewUrl,
      width: result.value.width,
      height: result.value.height,
      parameters: {
        threshold: options.value.threshold,
        simplifyTolerance: options.value.simplifyTolerance,
        smoothness: options.value.smoothness,
        color: options.value.color,
        lineWidth: options.value.lineWidth,
        outerWidth: options.value.outerWidth,
        rotation: options.value.rotation,
        autoRotate: options.value.autoRotate,
        trim: options.value.trim,
        preserveOriginalSize: options.value.preserveOriginalSize,
        allSubjects: options.value.allSubjects,
        hole: holeState.value.enabled
          ? {
              x: holeState.value.x / 100,
              y: holeState.value.y / 100,
              radius: holeState.value.radius / 100,
            }
          : null,
      },
      files: {
        svg: result.value.svg,
        svgReal: result.value.svgReal,
        flippedSvg: result.value.flippedSvg,
        flippedSvgReal: result.value.flippedSvgReal,
        outerSvg: result.value.outerSvg,
        flippedOuterSvg: result.value.flippedOuterSvg,
        maskUrl: result.value.maskUrl,
        innerUrl: result.value.innerUrl,
        finalUrl: result.value.finalUrl,
      },
    })
    requestOpen.value = false
    await router.push({ name: 'account-outline-request-detail', params: { id: request.id } })
  } catch {
    error.value = t('outlinePage.requestError')
  } finally {
    submitting.value = false
  }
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
      v-if="busy && !result"
      class="mt-4 flex min-h-[420px] flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-paper text-xs text-ink-muted"
    >
      <Loader2 class="size-6 animate-spin text-brand-500" aria-hidden="true" />
      {{ t('outlinePage.processing') }}
    </div>

    <OutlineUploadPanel v-else-if="!result" class="mt-4" :busy="busy" @pick="input?.click()" />

    <div v-else class="mt-4 grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px] xl:items-start">
      <div class="space-y-4">
        <OutlinePreview
          :result="result"
          :busy="busy"
          :hole-enabled="holeState.enabled"
          :file-name="fileName"
          @place-hole="placeHole"
          @replace="input?.click()"
        />
        <OutlineDownloads
          :result="result"
          :busy="busy"
          @download="download"
          @request="openRequest"
          @zip="downloadAll"
        />
      </div>
      <OutlineParameters v-model:options="options" v-model:hole-state="holeState" :busy="busy" />
    </div>

    <OutlineRequestDialog
      :open="requestOpen"
      :submitting="submitting"
      :default-name="auth.user?.name ?? ''"
      :default-email="auth.user?.email ?? ''"
      @update:open="requestOpen = $event"
      @submit="submitRequest"
    />
  </div>
</template>
