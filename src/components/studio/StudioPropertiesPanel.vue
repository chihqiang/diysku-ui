<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import SideSheet from '@/components/ui/SideSheet.vue'
import StudioProperties from '@/components/studio/StudioProperties.vue'
import type { FontDefinition, ImageMask, StudioSelection } from '@/types'

defineProps<{
  selection: StudioSelection | null
  fonts: FontDefinition[]
  designName: string
  productName: string
  stageName: string
  saving: boolean
  dirty: boolean
  printAspect: number
  mobileOpen: boolean
}>()
const emit = defineEmits<{
  'update:mobileOpen': [value: boolean]
  update: [patch: Partial<StudioSelection>]
  rename: [value: string]
  save: []
  duplicate: []
  delete: []
  'replace-image': [src: string]
  'mask-image': [mask: ImageMask]
  'crop-image': [ratio: number | null]
}>()
const { t } = useI18n()
</script>

<template>
  <aside class="hidden w-[300px] shrink-0 border-l border-line bg-cream xl:block">
    <StudioProperties
      :selection="selection"
      :fonts="fonts"
      :design-name="designName"
      :product-name="productName"
      :stage-name="stageName"
      :saving="saving"
      :dirty="dirty"
      :print-aspect="printAspect"
      @update="emit('update', $event)"
      @rename="emit('rename', $event)"
      @save="emit('save')"
      @duplicate="emit('duplicate')"
      @delete="emit('delete')"
      @replace-image="emit('replace-image', $event)"
      @mask-image="emit('mask-image', $event)"
      @crop-image="emit('crop-image', $event)"
    />
  </aside>

  <SideSheet
    :open="mobileOpen"
    :title="t('studio.editLayer')"
    side="right"
    class="max-w-sm bg-cream xl:hidden"
    @update:open="emit('update:mobileOpen', $event)"
  >
    <StudioProperties
      :selection="selection"
      :fonts="fonts"
      :design-name="designName"
      :product-name="productName"
      :stage-name="stageName"
      :saving="saving"
      :dirty="dirty"
      :print-aspect="printAspect"
      @update="emit('update', $event)"
      @rename="emit('rename', $event)"
      @save="emit('save')"
      @duplicate="emit('duplicate')"
      @delete="emit('delete')"
      @replace-image="emit('replace-image', $event)"
      @mask-image="emit('mask-image', $event)"
      @crop-image="emit('crop-image', $event)"
      @close-panel="emit('update:mobileOpen', false)"
    />
  </SideSheet>
</template>
