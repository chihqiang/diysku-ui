/** 设计对象属性面板组件。 */
<script setup lang="ts">
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Copy,
  Crop,
  ImagePlus,
  RotateCw,
  Save,
  Trash2,
} from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import Badge from '@/components/ui/Badge.vue'
import { Button } from '@/components/ui/button'
import Input from '@/components/ui/Input.vue'
import Select from '@/components/ui/Select.vue'
import Slider from '@/components/ui/Slider.vue'
import Textarea from '@/components/ui/Textarea.vue'
import type { FontDefinition, ImageMask, StudioSelection } from '@/types'
import { DesignObjectKind } from '@/types'

const { t } = useI18n()

const props = defineProps<{
  selection: StudioSelection | null
  fonts: FontDefinition[]
  designName: string
  productName: string
  stageName: string
  saving: boolean
  dirty: boolean
  printAspect: number
}>()

const emit = defineEmits<{
  update: [patch: Partial<StudioSelection>]
  rename: [name: string]
  save: []
  duplicate: []
  delete: []
  'close-panel': []
  'replace-image': [src: string]
  'mask-image': [mask: ImageMask]
  'crop-image': [ratio: number | null]
}>()

const palette = [
  '#191713',
  '#fffdf8',
  '#ff4d00',
  '#d9f24f',
  '#6f7654',
  '#2f4b7c',
  '#b04a5a',
  '#f3c9b6',
]

/** 可选字体列表。 */
const fontOptions = computed(() =>
  props.fonts.map((font) => ({ label: font.label, value: font.family })),
)

/** 当前选中对象是否为文本。 */
const isText = computed(() => props.selection?.kind === DesignObjectKind.Text)

/** 当前选中对象是否为剪贴画。 */
const isClipart = computed(() => props.selection?.kind === DesignObjectKind.Clipart)

/** 当前选中对象是否为图片。 */
const isImage = computed(() => props.selection?.kind === DesignObjectKind.Image)

/** 当前选中对象是否为组合。 */
const isGroup = computed(() => props.selection?.kind === DesignObjectKind.Group)

/** 当前选中对象的类型名称。 */
const kindLabel = computed(() => {
  switch (props.selection?.kind) {
    case DesignObjectKind.Text:
      return t('studio.kindText')
    case DesignObjectKind.Image:
      return t('studio.kindImage')
    case DesignObjectKind.Clipart:
      return t('studio.kindClipart')
    case DesignObjectKind.Group:
      return t('studio.kindGroup')
    default:
      return t('studio.kindShape')
  }
})

const replaceInput = ref<HTMLInputElement | null>(null)

const masks: { value: ImageMask; labelKey: string }[] = [
  { value: 'none', labelKey: 'studio.maskNone' },
  { value: 'circle', labelKey: 'studio.maskCircle' },
  { value: 'rounded', labelKey: 'studio.maskRounded' },
  { value: 'star', labelKey: 'studio.maskStar' },
]

/**
 * 把局部修改应用到当前选中对象。
 */
function patch(partial: Partial<StudioSelection>): void {
  emit('update', partial)
}

/**
 * 处理替换图片的文件选择。
 */
function onReplaceFile(event: Event): void {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = () => {
    emit('replace-image', String(reader.result))
    ;(event.target as HTMLInputElement).value = ''
  }
  reader.readAsDataURL(file)
}
</script>

<template>
  <div class="flex h-full flex-col">
    <header class="flex items-center justify-between border-b border-line px-5 py-4">
      <div>
        <p class="text-[9px] font-bold tracking-[0.18em] text-ink-muted uppercase">
          {{ selection ? t('studio.selectedLayer') : t('studio.document') }}
        </p>
        <h2 class="font-display text-xl leading-tight font-semibold text-ink">
          {{ selection ? selection.name : t('studio.yourDesign') }}
        </h2>
      </div>
      <button
        type="button"
        class="grid size-8 place-items-center rounded-full text-ink-muted hover:bg-ink/5 xl:hidden"
        :aria-label="t('common.close')"
        @click="emit('close-panel')"
      >
        <span class="text-lg leading-none">×</span>
      </button>
    </header>

    <div class="studio-scroll flex-1 overflow-y-auto">
      <template v-if="selection">
        <div class="space-y-5 p-5">
          <div class="flex items-center gap-2">
            <Badge tone="outline">{{ kindLabel }}</Badge>
            <span class="text-[10px] text-ink-muted">
              {{ Math.round(selection.width) }} × {{ Math.round(selection.height) }} px
            </span>
          </div>

          <!-- 文字 -->
          <template v-if="isText">
            <div class="space-y-1.5">
              <p class="text-[10px] font-bold tracking-[0.1em] text-ink uppercase">
                {{ t('studio.copy') }}
              </p>
              <Textarea
                :model-value="selection.text ?? ''"
                :rows="3"
                class="text-sm"
                @update:model-value="patch({ text: $event })"
              />
            </div>

            <div class="space-y-1.5">
              <p class="text-[10px] font-bold tracking-[0.1em] text-ink uppercase">
                {{ t('studio.font') }}
              </p>
              <Select
                :model-value="selection.fontFamily"
                :options="fontOptions"
                :placeholder="t('studio.font')"
                @update:model-value="patch({ fontFamily: $event })"
              />
            </div>

            <div>
              <div class="flex items-center justify-between">
                <p class="text-[10px] font-bold tracking-[0.1em] text-ink uppercase">
                  {{ t('studio.size') }}
                </p>
                <span class="text-[10px] font-semibold text-ink-muted"
                  >{{ Math.round(selection.fontSize ?? 0) }} px</span
                >
              </div>
              <Slider
                class="mt-2"
                :model-value="Math.round(selection.fontSize ?? 16)"
                :min="8"
                :max="160"
                :step="1"
                @update:model-value="patch({ fontSize: $event })"
              />
            </div>

            <div class="grid grid-cols-3 gap-1.5">
              <button
                v-for="align in [
                  { value: 'left', icon: AlignLeft },
                  { value: 'center', icon: AlignCenter },
                  { value: 'right', icon: AlignRight },
                ]"
                :key="align.value"
                type="button"
                class="flex h-9 items-center justify-center rounded-lg border transition-colors"
                :class="
                  selection.textAlign === align.value
                    ? 'border-ink bg-ink text-paper'
                    : 'border-line text-ink-soft hover:border-ink/30'
                "
                :aria-label="
                  align.value === 'left'
                    ? t('studio.alignLeft')
                    : align.value === 'center'
                      ? t('studio.alignCenter')
                      : t('studio.alignRight')
                "
                @click="patch({ textAlign: align.value })"
              >
                <component :is="align.icon" class="size-4" aria-hidden="true" />
              </button>
            </div>

            <div>
              <div class="flex items-center justify-between">
                <p class="text-[10px] font-bold tracking-[0.1em] text-ink uppercase">
                  {{ t('studio.letterSpacing') }}
                </p>
                <span class="text-[10px] text-ink-muted">{{ selection.charSpacing ?? 0 }}</span>
              </div>
              <Slider
                class="mt-2"
                :model-value="selection.charSpacing ?? 0"
                :min="-50"
                :max="500"
                :step="10"
                @update:model-value="patch({ charSpacing: $event })"
              />
            </div>

            <div>
              <div class="flex items-center justify-between">
                <p class="text-[10px] font-bold tracking-[0.1em] text-ink uppercase">
                  {{ t('studio.lineHeight') }}
                </p>
                <span class="text-[10px] text-ink-muted">{{
                  (selection.lineHeight ?? 1).toFixed(2)
                }}</span>
              </div>
              <Slider
                class="mt-2"
                :model-value="selection.lineHeight ?? 1"
                :min="0.8"
                :max="2"
                :step="0.05"
                @update:model-value="patch({ lineHeight: $event })"
              />
            </div>
            <div v-if="selection.isPathText">
              <div class="flex items-center justify-between">
                <p class="text-[10px] font-bold tracking-[0.1em] text-ink uppercase">
                  {{ t('studio.pathStrength') }}
                </p>
                <span class="text-[10px] text-ink-muted">{{
                  (selection.pathStrength ?? 1).toFixed(2)
                }}</span>
              </div>
              <Slider
                class="mt-2"
                :model-value="selection.pathStrength ?? 1"
                :min="0.2"
                :max="2"
                :step="0.05"
                :label="t('studio.pathStrength')"
                @update:model-value="patch({ pathStrength: $event })"
              />
            </div>
          </template>

          <!-- 图片编辑 -->
          <template v-if="isImage">
            <div class="rounded-2xl border border-line bg-paper p-3">
              <div class="flex items-center justify-between gap-2">
                <div>
                  <p class="text-[10px] font-bold tracking-[0.1em] text-ink uppercase">
                    {{ t('studio.imageTools') }}
                  </p>
                  <p class="mt-0.5 text-[10px] text-ink-muted">{{ t('studio.imageToolsBody') }}</p>
                  <p v-if="selection.ppi" class="mt-1 text-[10px] font-semibold">
                    <span :class="selection.ppi < 150 ? 'text-amber-700' : 'text-emerald-700'">
                      {{ t('studio.imagePpi', { ppi: selection.ppi }) }}
                      · {{ selection.ppi < 150 ? t('studio.imageLow') : t('studio.imageGood') }}
                    </span>
                  </p>
                </div>
                <input
                  ref="replaceInput"
                  type="file"
                  accept="image/*"
                  class="hidden"
                  @change="onReplaceFile"
                />
                <Button variant="outline" size="sm" @click="replaceInput?.click()">
                  <ImagePlus class="size-3.5" aria-hidden="true" />
                  {{ t('studio.replaceImage') }}
                </Button>
              </div>
            </div>

            <div>
              <div class="flex items-center justify-between">
                <p class="text-[10px] font-bold tracking-[0.1em] text-ink uppercase">
                  {{ t('studio.brightness') }}
                </p>
                <span class="text-[10px] text-ink-muted">{{ selection.brightness ?? 0 }}</span>
              </div>
              <Slider
                class="mt-2"
                :model-value="selection.brightness ?? 0"
                :min="-100"
                :max="100"
                :step="1"
                @update:model-value="patch({ brightness: $event })"
              />
            </div>

            <div>
              <div class="flex items-center justify-between">
                <p class="text-[10px] font-bold tracking-[0.1em] text-ink uppercase">
                  {{ t('studio.saturation') }}
                </p>
                <span class="text-[10px] text-ink-muted">{{ selection.saturation ?? 0 }}</span>
              </div>
              <Slider
                class="mt-2"
                :model-value="selection.saturation ?? 0"
                :min="-100"
                :max="100"
                :step="1"
                @update:model-value="patch({ saturation: $event })"
              />
            </div>

            <div>
              <div class="flex items-center justify-between">
                <p class="text-[10px] font-bold tracking-[0.1em] text-ink uppercase">
                  {{ t('studio.contrast') }}
                </p>
                <span class="text-[10px] text-ink-muted">{{ selection.contrast ?? 0 }}</span>
              </div>
              <Slider
                class="mt-2"
                :model-value="selection.contrast ?? 0"
                :min="-100"
                :max="100"
                :step="1"
                @update:model-value="patch({ contrast: $event })"
              />
            </div>

            <div>
              <p class="text-[10px] font-bold tracking-[0.1em] text-ink uppercase">
                {{ t('studio.imageMask') }}
              </p>
              <div class="mt-2 grid grid-cols-2 gap-1.5">
                <button
                  v-for="mask in masks"
                  :key="mask.value"
                  type="button"
                  class="rounded-lg border px-2 py-2 text-[10px] font-semibold transition-colors"
                  :class="
                    (selection.mask ?? 'none') === mask.value
                      ? 'border-ink bg-ink text-paper'
                      : 'border-line text-ink-soft hover:border-ink/30'
                  "
                  @click="emit('mask-image', mask.value)"
                >
                  {{ t(mask.labelKey) }}
                </button>
              </div>
            </div>

            <div>
              <p
                class="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.1em] text-ink uppercase"
              >
                <Crop class="size-3.5" aria-hidden="true" />
                {{ t('studio.cropImage') }}
              </p>
              <div class="mt-2 grid grid-cols-2 gap-1.5">
                <Button variant="outline" size="sm" @click="emit('crop-image', printAspect)">
                  {{ t('studio.cropToPrint') }}
                </Button>
                <Button variant="outline" size="sm" @click="emit('crop-image', 1)">
                  {{ t('studio.cropSquare') }}
                </Button>
                <Button variant="outline" size="sm" @click="emit('crop-image', 4 / 5)">
                  {{ t('studio.cropPortrait') }}
                </Button>
                <Button variant="outline" size="sm" @click="emit('crop-image', null)">
                  {{ t('studio.cropReset') }}
                </Button>
              </div>
            </div>

            <Button
              variant="ghost"
              size="sm"
              class="w-full"
              @click="patch({ brightness: 0, saturation: 0, contrast: 0 })"
            >
              {{ t('studio.resetAdjustments') }}
            </Button>
          </template>

          <!-- 填充 -->
          <div v-if="!isImage && !isGroup">
            <p class="text-[10px] font-bold tracking-[0.1em] text-ink uppercase">
              {{ isClipart ? t('studio.clipartColour') : t('studio.colour') }}
            </p>
            <div class="mt-2 flex flex-wrap gap-1.5">
              <button
                v-for="color in palette"
                :key="color"
                type="button"
                class="size-7 rounded-full border-2 transition-transform hover:scale-110"
                :class="selection.fill === color ? 'border-brand-500' : 'border-ink/10'"
                :style="{ backgroundColor: color }"
                :aria-label="color"
                @click="patch({ fill: color })"
              />
              <label
                class="relative grid size-7 cursor-pointer place-items-center overflow-hidden rounded-full border border-ink/10 bg-gradient-to-br from-red-400 via-yellow-300 to-blue-500"
                :aria-label="t('studio.customColour')"
              >
                <input
                  type="color"
                  :value="selection.fill ?? '#191713'"
                  class="absolute inset-0 size-full cursor-pointer opacity-0"
                  @input="patch({ fill: ($event.target as HTMLInputElement).value })"
                />
              </label>
            </div>
            <p class="mt-1.5 text-[9px] text-ink-muted">
              {{ selection.fill ?? t('studio.noFill') }}
            </p>
          </div>

          <div>
            <div class="flex items-center justify-between">
              <p class="text-[10px] font-bold tracking-[0.1em] text-ink uppercase">
                {{ t('studio.opacity') }}
              </p>
              <span class="text-[10px] text-ink-muted"
                >{{ Math.round(selection.opacity * 100) }}%</span
              >
            </div>
            <Slider
              class="mt-2"
              :model-value="Math.round(selection.opacity * 100)"
              :min="5"
              :max="100"
              :step="1"
              @update:model-value="patch({ opacity: $event / 100 })"
            />
          </div>

          <div>
            <div class="flex items-center justify-between">
              <p class="text-[10px] font-bold tracking-[0.1em] text-ink uppercase">
                {{ t('studio.rotation') }}
              </p>
              <span class="text-[10px] text-ink-muted">{{ selection.rotation }}°</span>
            </div>
            <Slider
              class="mt-2"
              :model-value="selection.rotation"
              :min="-180"
              :max="180"
              :step="1"
              @update:model-value="patch({ rotation: $event })"
            />
          </div>

          <div
            v-if="selection.locked"
            class="rounded-xl bg-amber-50 px-3 py-2.5 text-[10px] leading-relaxed text-amber-800"
          >
            {{ t('studio.lockedNote') }}
          </div>

          <div class="grid grid-cols-2 gap-2 border-t border-line pt-4">
            <Button variant="outline" size="sm" @click="emit('duplicate')">
              <Copy class="size-3.5" aria-hidden="true" />
              {{ t('studio.duplicate') }}
            </Button>
            <Button
              variant="outline"
              size="sm"
              class="text-red-600 hover:border-red-300 hover:bg-red-50"
              @click="emit('delete')"
            >
              <Trash2 class="size-3.5" aria-hidden="true" />
              {{ t('studio.delete') }}
            </Button>
          </div>
        </div>
      </template>

      <!-- 文档面板 -->
      <template v-else>
        <div class="space-y-5 p-5">
          <div class="space-y-1.5">
            <p class="text-[10px] font-bold tracking-[0.1em] text-ink uppercase">
              {{ t('studio.designName') }}
            </p>
            <Input
              :model-value="designName"
              :placeholder="t('studio.untitled')"
              @update:model-value="emit('rename', String($event))"
            />
            <p class="text-[9px] text-ink-muted">
              {{ t('studio.savedToBrowser') }}
            </p>
          </div>

          <div class="rounded-2xl bg-paper p-4">
            <dl class="space-y-2 text-[11px]">
              <div class="flex justify-between gap-3">
                <dt class="text-ink-muted">{{ t('studio.product') }}</dt>
                <dd class="text-right font-semibold text-ink">{{ productName }}</dd>
              </div>
              <div class="flex justify-between gap-3">
                <dt class="text-ink-muted">{{ t('studio.activeStage') }}</dt>
                <dd class="font-semibold text-ink">{{ stageName }}</dd>
              </div>
              <div class="flex justify-between gap-3">
                <dt class="text-ink-muted">{{ t('studio.status') }}</dt>
                <dd class="font-semibold" :class="dirty ? 'text-brand-600' : 'text-emerald-600'">
                  {{ dirty ? t('studio.unsavedChanges') : t('studio.allChangesSaved') }}
                </dd>
              </div>
            </dl>
          </div>

          <div class="rounded-2xl bg-lime/30 p-4">
            <p class="flex items-center gap-1.5 text-[11px] font-semibold text-ink">
              <RotateCw class="size-3.5" aria-hidden="true" />
              {{ t('studio.editAnything') }}
            </p>
            <p class="mt-1 text-[10px] leading-relaxed text-ink/70">
              {{ t('studio.editAnythingBody') }}
            </p>
          </div>

          <Button block :loading="saving" @click="emit('save')">
            <Save class="size-4" aria-hidden="true" />
            {{ t('studio.saveDesign') }}
          </Button>
          <p class="text-center text-[9px] text-ink-muted">
            {{ t('studio.tip') }}
          </p>
        </div>
      </template>
    </div>
  </div>
</template>
