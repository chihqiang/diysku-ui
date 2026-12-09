/** 设计导出对话框组件。 */
<script setup lang="ts">
import { Download } from 'lucide-vue-next'
import { computed, reactive } from 'vue'
import { useI18n } from 'vue-i18n'

import { Button } from '@/components/ui/button'
import Input from '@/components/ui/Input.vue'
import Label from '@/components/ui/Label.vue'
import Modal from '@/components/ui/Modal.vue'
import Select from '@/components/ui/Select.vue'
import Switch from '@/components/ui/Switch.vue'
import type { StudioExportOptions } from '@/types'

const open = defineModel<boolean>('open', { default: false })
const props = defineProps<{ stageCount: number; busy: boolean; printAspect: number }>()
const emit = defineEmits<{ export: [options: StudioExportOptions] }>()
const { t } = useI18n()

const form = reactive<StudioExportOptions>({
  format: 'png',
  scope: 'current',
  includeBase: true,
  width: 30,
  unit: 'cm',
  dpi: 300,
  bleed: 0,
  cropMarks: true,
})

/** 导出格式选项。 */
const formatOptions = computed(() => [
  { value: 'png', label: t('studio.exportFormatPng') },
  { value: 'svg', label: t('studio.exportFormatSvg') },
  { value: 'pdf', label: t('studio.exportFormatPdf') },
])

/** 导出尺寸单位选项。 */
const unitOptions = computed(() => [
  { value: 'cm', label: t('studio.unitCm') },
  { value: 'in', label: t('studio.unitIn') },
])

/** 导出分辨率选项。 */
const dpiOptions = computed(() => [
  { value: '150', label: '150 DPI' },
  { value: '300', label: '300 DPI' },
  { value: '600', label: '600 DPI' },
])

/** 导出范围选项。 */
const scopeOptions = computed(() => [
  { value: 'current', label: t('studio.exportCurrentStage') },
  { value: 'all', label: t('studio.exportAllStages', { count: props.stageCount }) },
])

/** 导出宽度及其单位。 */
const outputWidth = computed(() => `${form.width} ${form.unit}`)

/** 按打印比例换算后的导出高度。 */
const outputHeight = computed(() => {
  if (!Number.isFinite(form.width) || form.width <= 0 || props.printAspect <= 0) return '—'
  return `${(form.width / props.printAspect).toFixed(1)} ${form.unit}`
})

/**
 * 提交当前表单。
 */
function submit(): void {
  const width = Number(form.width)
  if (!Number.isFinite(width) || width <= 0) return
  emit('export', { ...form, width })
}
</script>

<template>
  <Modal
    v-model:open="open"
    :title="t('studio.exportTitle')"
    :description="t('studio.exportBody')"
    class="max-w-xl"
  >
    <div class="space-y-4">
      <div class="space-y-1.5">
        <Label for="export-format">{{ t('studio.exportFormat') }}</Label>
        <Select id="export-format" v-model="form.format" :options="formatOptions" />
      </div>

      <div class="space-y-1.5">
        <Label for="export-scope">{{ t('studio.exportScope') }}</Label>
        <Select id="export-scope" v-model="form.scope" :options="scopeOptions" />
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class="space-y-1.5">
          <Label for="export-width">{{ t('studio.exportWidth') }}</Label>
          <div class="flex gap-2">
            <Input id="export-width" v-model="form.width" type="number" min="1" max="200" />
            <Select v-model="form.unit" :options="unitOptions" class="w-24 shrink-0" />
          </div>
          <p class="text-[10px] text-ink-muted">{{ outputWidth }} × {{ outputHeight }}</p>
        </div>
        <div class="space-y-1.5">
          <Label for="export-dpi">{{ t('studio.exportDpi') }}</Label>
          <Select
            id="export-dpi"
            :model-value="String(form.dpi)"
            :options="dpiOptions"
            @update:model-value="form.dpi = Number($event) as 150 | 300 | 600"
          />
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class="space-y-1.5">
          <Label for="export-bleed">{{ t('studio.exportBleed') }}</Label>
          <Input id="export-bleed" v-model="form.bleed" type="number" min="0" max="20" step="0.5" />
        </div>
        <div class="flex items-end">
          <div
            class="flex w-full items-center justify-between gap-3 rounded-xl border border-line bg-paper px-3 py-2.5"
          >
            <div>
              <p class="text-xs font-semibold text-ink">{{ t('studio.exportCropMarks') }}</p>
              <p class="text-[10px] text-ink-muted">{{ t('studio.exportCropMarksBody') }}</p>
            </div>
            <Switch v-model="form.cropMarks" />
          </div>
        </div>
      </div>

      <div
        class="flex items-center justify-between gap-3 rounded-xl border border-line bg-paper px-3 py-2.5"
      >
        <div>
          <p class="text-xs font-semibold text-ink">{{ t('studio.exportIncludeBase') }}</p>
          <p class="text-[10px] text-ink-muted">{{ t('studio.exportIncludeBaseBody') }}</p>
        </div>
        <Switch v-model="form.includeBase" />
      </div>
      <p v-if="form.includeBase" class="text-[10px] text-ink-muted">
        {{ t('studio.exportMockupHint') }}
      </p>

      <div class="flex justify-end gap-2 border-t border-line pt-4">
        <Button variant="ghost" @click="open = false">{{ t('common.cancel') }}</Button>
        <Button :loading="props.busy" @click="submit">
          <Download class="size-4" aria-hidden="true" />
          {{ t('studio.exportAction') }}
        </Button>
      </div>
    </div>
  </Modal>
</template>
