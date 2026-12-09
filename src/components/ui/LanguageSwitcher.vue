/** 语言切换组件。 */
<script setup lang="ts">
import { Check, Globe2 } from 'lucide-vue-next'
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuTrigger,
} from 'reka-ui'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { availableLocales, setLocale } from '@/i18n'
import type { Locale } from '@/types'
import { cn } from '@/utils/cn'

const props = withDefaults(
  defineProps<{
    theme?: 'light' | 'dark'
    compact?: boolean
  }>(),
  { theme: 'light', compact: false },
)

const { locale } = useI18n()

/** 当前选中的语言选项。 */
const current = computed(
  () => availableLocales.find((item) => item.value === locale.value) ?? availableLocales[0],
)

/**
 * 切换界面语言。
 */
function choose(value: Locale): void {
  setLocale(value)
}
</script>

<template>
  <DropdownMenuRoot>
    <DropdownMenuTrigger
      :class="
        cn(
          'inline-flex h-10 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold transition-colors',
          props.theme === 'dark'
            ? 'text-paper/70 hover:bg-paper/10 hover:text-paper'
            : 'text-ink-soft hover:bg-ink/5 hover:text-ink',
        )
      "
      :aria-label="$t('nav.language')"
    >
      <Globe2 class="size-4" aria-hidden="true" />
      <span v-if="!props.compact" class="hidden sm:inline">{{ current?.short }}</span>
    </DropdownMenuTrigger>
    <DropdownMenuPortal>
      <DropdownMenuContent
        :side-offset="10"
        align="end"
        class="z-[90] w-44 rounded-2xl border border-line bg-cream p-1.5 shadow-lift data-[state=open]:animate-fade-in"
      >
        <DropdownMenuItem
          v-for="item in availableLocales"
          :key="item.value"
          class="flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm text-ink outline-none select-none data-[highlighted]:bg-paper-deep"
          @select="choose(item.value)"
        >
          <span>{{ item.label }}</span>
          <Check
            v-if="item.value === current?.value"
            class="size-4 text-brand-500"
            aria-hidden="true"
          />
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>
