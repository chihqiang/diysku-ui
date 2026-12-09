/** 商品卡片组件。 */
<script setup lang="ts">
import { ArrowUpRight } from 'lucide-vue-next'

import type { Product } from '@/types'
import { cn } from '@/utils/cn'
import Price from '@/components/ui/Price.vue'
import RatingStars from '@/components/ui/RatingStars.vue'
import { useI18n } from 'vue-i18n'

const props = withDefaults(defineProps<{ product: Product; class?: string }>(), { class: '' })
const { t } = useI18n()
</script>

<template>
  <RouterLink :to="`/products/${props.product.slug}`" :class="cn('group block', props.class)">
    <div class="relative overflow-hidden rounded-3xl border border-line/80 bg-[#efe9df]">
      <div class="aspect-[4/5] overflow-hidden">
        <img
          :src="props.product.images[0]"
          :alt="props.product.name"
          loading="lazy"
          class="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
      </div>

      <div class="absolute top-3 left-3 flex flex-col items-start gap-1.5">
        <span
          v-if="props.product.compareAtPrice"
          class="rounded-full bg-brand-500 px-2.5 py-1 text-[10px] font-bold tracking-[0.08em] text-white uppercase"
        >
          {{ t('common.sale') }}
        </span>
        <span
          v-if="props.product.tags.includes('bestseller')"
          class="rounded-full bg-cream/90 px-2.5 py-1 text-[10px] font-bold tracking-[0.08em] text-ink uppercase backdrop-blur"
        >
          {{ t('common.bestseller') }}
        </span>
      </div>

      <div
        class="absolute right-3 bottom-3 flex size-10 translate-y-2 items-center justify-center rounded-full bg-ink text-paper opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100"
        aria-hidden="true"
      >
        <ArrowUpRight class="size-4" />
      </div>
    </div>

    <div class="mt-3 space-y-1 sm:flex sm:items-start sm:justify-between sm:gap-3 sm:space-y-0">
      <div class="min-w-0">
        <h3 class="truncate text-sm font-semibold text-ink">
          {{ props.product.name }}
        </h3>
        <p class="mt-0.5 truncate text-xs text-ink-muted">
          {{ props.product.tagline }}
        </p>
      </div>
      <Price
        :amount="props.product.basePrice"
        :compare-at="props.product.compareAtPrice"
        size="sm"
        class="shrink-0"
      />
    </div>
    <div class="mt-2 flex items-center justify-between gap-2">
      <RatingStars :rating="props.product.rating" :count="props.product.reviewCount" />
      <span
        class="hidden text-[10px] font-semibold tracking-[0.1em] text-ink-muted uppercase sm:inline"
      >
        {{ props.product.stages.length }}
        {{ props.product.stages.length === 1 ? t('common.stage') : t('common.stages') }}
      </span>
    </div>
  </RouterLink>
</template>
