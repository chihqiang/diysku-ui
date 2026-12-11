<script setup lang="ts">
import {
  ArrowLeft,
  CircleHelp,
  Download,
  Eye,
  EyeOff,
  Group as GroupIcon,
  Magnet,
  Redo2,
  Save,
  Share2,
  ShoppingBag,
  Undo2,
  Ungroup,
} from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'

import LanguageSwitcher from '@/components/ui/LanguageSwitcher.vue'
import Logo from '@/components/ui/Logo.vue'
import { Button } from '@/components/ui/button'
import StudioFileMenu from '@/components/studio/StudioFileMenu.vue'
import { useLabels } from '@/composables/useLabels'
import { Currency, type Product, type ProductStage, type StudioGroupingState } from '@/types'
import { formatMoney } from '@/utils/money'

defineProps<{
  product: Product
  activeStage?: ProductStage
  stageCount: number
  dirty: boolean
  saving: boolean
  adding: boolean
  itemTotal: number
  canUndo: boolean
  canRedo: boolean
  grouping: StudioGroupingState
  autoSnap: boolean
  showPrintArea: boolean
  variantUnavailable: boolean
}>()
const emit = defineEmits<{
  back: []
  import: [text: string]
  export: []
  clear: []
  help: []
  'open-export': []
  share: []
  undo: []
  redo: []
  group: []
  ungroup: []
  save: []
  'add-to-cart': []
  'update:autoSnap': [value: boolean]
  'update:showPrintArea': [value: boolean]
}>()
const { t } = useI18n()
const labels = useLabels()
</script>

<template>
  <header
    class="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-paper/10 bg-ink px-3 text-paper sm:px-5"
  >
    <div class="flex min-w-0 items-center gap-2 sm:gap-4">
      <button
        type="button"
        class="grid size-9 shrink-0 place-items-center rounded-full text-paper/70 transition-colors hover:bg-paper/10 hover:text-paper"
        :aria-label="t('studio.backToProduct')"
        @click="emit('back')"
      >
        <ArrowLeft class="size-4" aria-hidden="true" />
      </button>
      <div class="hidden sm:block"><Logo size="sm" theme="dark" /></div>
      <span class="hidden h-6 w-px bg-paper/15 sm:block" aria-hidden="true" />
      <div class="min-w-0">
        <p class="truncate text-xs font-semibold text-paper/90">{{ product.name }}</p>
        <p class="truncate text-[9px] tracking-[0.12em] text-paper/40 uppercase">
          {{ activeStage ? labels.stageName(activeStage) : t('studio.stageFront') }} ·
          {{ t('studio.stageCount', { count: stageCount }) }}
          · {{ dirty ? t('studio.unsaved') : t('studio.saved') }}
        </p>
      </div>
    </div>

    <div class="flex items-center gap-1 sm:gap-2">
      <StudioFileMenu
        @import="emit('import', $event)"
        @export="emit('export')"
        @clear="emit('clear')"
      />
      <button
        type="button"
        class="grid size-9 place-items-center rounded-full text-paper/70 transition-colors hover:bg-paper/10 hover:text-paper"
        :aria-label="t('studio.helpTitle')"
        @click="emit('help')"
      >
        <CircleHelp class="size-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        class="grid size-9 place-items-center rounded-full text-paper/70 transition-colors hover:bg-paper/10 hover:text-paper"
        :aria-label="t('studio.export')"
        @click="emit('open-export')"
      >
        <Download class="size-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        class="grid size-9 place-items-center rounded-full text-paper/70 transition-colors hover:bg-paper/10 hover:text-paper"
        :aria-label="t('studio.share')"
        @click="emit('share')"
      >
        <Share2 class="size-4" aria-hidden="true" />
      </button>
      <div class="hidden items-center rounded-full bg-paper/5 p-0.5 sm:flex">
        <button
          type="button"
          class="grid size-8 place-items-center rounded-full text-paper/70 transition-colors hover:bg-paper/10 hover:text-paper disabled:opacity-30"
          :disabled="!canUndo"
          :aria-label="t('studio.undo')"
          @click="emit('undo')"
        >
          <Undo2 class="size-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          class="grid size-8 place-items-center rounded-full text-paper/70 transition-colors hover:bg-paper/10 hover:text-paper disabled:opacity-30"
          :disabled="!canRedo"
          :aria-label="t('studio.redo')"
          @click="emit('redo')"
        >
          <Redo2 class="size-4" aria-hidden="true" />
        </button>
      </div>

      <div v-if="grouping.canGroup || grouping.canUngroup" class="flex items-center gap-0.5">
        <button
          v-if="grouping.canGroup"
          type="button"
          class="grid size-8 place-items-center rounded-full text-paper/70 transition-colors hover:bg-paper/10 hover:text-paper"
          :aria-label="t('studio.group')"
          @click="emit('group')"
        >
          <GroupIcon class="size-4" aria-hidden="true" />
        </button>
        <button
          v-if="grouping.canUngroup"
          type="button"
          class="grid size-8 place-items-center rounded-full text-paper/70 transition-colors hover:bg-paper/10 hover:text-paper"
          :aria-label="t('studio.ungroup')"
          @click="emit('ungroup')"
        >
          <Ungroup class="size-4" aria-hidden="true" />
        </button>
      </div>

      <button
        type="button"
        class="grid size-9 place-items-center rounded-full transition-colors"
        :class="
          autoSnap ? 'bg-paper/10 text-paper' : 'text-paper/70 hover:bg-paper/10 hover:text-paper'
        "
        :aria-label="t('studio.autoSnap')"
        :aria-pressed="autoSnap"
        @click="emit('update:autoSnap', !autoSnap)"
      >
        <Magnet class="size-4" aria-hidden="true" />
      </button>

      <button
        type="button"
        class="grid size-9 place-items-center rounded-full text-paper/70 transition-colors hover:bg-paper/10 hover:text-paper"
        :aria-label="showPrintArea ? t('studio.hidePrintArea') : t('studio.showPrintArea')"
        @click="emit('update:showPrintArea', !showPrintArea)"
      >
        <Eye v-if="showPrintArea" class="size-4" aria-hidden="true" />
        <EyeOff v-else class="size-4" aria-hidden="true" />
      </button>

      <Button
        variant="ghost"
        size="sm"
        class="hidden text-paper hover:bg-paper/10 sm:inline-flex"
        :loading="saving"
        @click="emit('save')"
      >
        <Save class="size-4" aria-hidden="true" />
        {{ t('studio.save') }}
      </Button>

      <LanguageSwitcher theme="dark" class="hidden sm:inline-flex" />
      <Button
        variant="lime"
        size="sm"
        :loading="adding"
        :disabled="variantUnavailable"
        @click="emit('add-to-cart')"
      >
        <ShoppingBag class="size-4" aria-hidden="true" />
        <span class="hidden sm:inline">{{ t('studio.addToBag') }}</span>
        <span>{{ formatMoney(itemTotal, Currency.USD) }}</span>
      </Button>
    </div>
  </header>
</template>
