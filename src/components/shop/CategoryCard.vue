/** 分类卡片组件。 */
<script setup lang="ts">
import { ArrowUpRight } from 'lucide-vue-next'

import type { Category } from '@/types'
import { useLabels } from '@/composables/useLabels'
import { useI18n } from 'vue-i18n'

const props = defineProps<{ category: Category; index?: number }>()
const { categoryName, categoryDescription } = useLabels()
const { t } = useI18n()
</script>

<template>
  <RouterLink
    :to="{ path: '/products', query: { category: props.category.slug } }"
    class="group relative flex min-h-52 flex-col justify-between overflow-hidden rounded-3xl p-5 sm:p-6"
    :style="{ backgroundColor: props.category.accent }"
  >
    <div class="relative z-10 max-w-[62%]">
      <span class="text-[10px] font-bold tracking-[0.16em] text-ink/50 uppercase">
        {{ String((props.index ?? 0) + 1).padStart(2, '0') }}
      </span>
      <h3 class="mt-2 font-display text-2xl leading-tight font-semibold text-ink">
        {{ categoryName(props.category) }}
      </h3>
      <p class="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink/60">
        {{ categoryDescription(props.category) }}
      </p>
      <span
        class="mt-4 inline-flex items-center gap-1 text-[11px] font-bold tracking-[0.12em] text-ink uppercase"
      >
        {{ t('home.shop') }}
        <ArrowUpRight
          class="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          aria-hidden="true"
        />
      </span>
    </div>

    <img
      v-if="props.category.image"
      :src="props.category.image"
      :alt="categoryName(props.category)"
      loading="lazy"
      class="pointer-events-none absolute -right-4 -bottom-8 h-[118%] w-auto rotate-[-6deg] object-contain mix-blend-multiply transition-transform duration-700 ease-out group-hover:-translate-y-2 group-hover:rotate-[-2deg]"
    />
  </RouterLink>
</template>
