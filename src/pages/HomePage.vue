/** 商城首页。 */
<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock3,
  Layers,
  RotateCcw,
  Sparkles,
  Star,
  Truck,
} from 'lucide-vue-next'

import { Button } from '@/components/ui/button'
import Badge from '@/components/ui/Badge.vue'
import CategoryCard from '@/components/shop/CategoryCard.vue'
import ProductCard from '@/components/shop/ProductCard.vue'
import TemplatePreview from '@/components/studio/TemplatePreview.vue'
import TestimonialCard from '@/components/shop/TestimonialCard.vue'
import Skeleton from '@/components/ui/Skeleton.vue'
import {
  listCategories,
  listCliparts,
  listProducts,
  listTemplates,
  listTestimonials,
} from '@/services/catalog.service'
import { CategoryType } from '@/types'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const { data: categories, isPending: categoriesPending } = useQuery({
  queryKey: ['home-categories'],
  queryFn: () => listCategories(CategoryType.Product),
})

const { data: featured, isPending: featuredPending } = useQuery({
  queryKey: ['home-featured-products'],
  queryFn: () => listProducts({ featured: true, pageSize: 4 }),
})

const { data: templates } = useQuery({
  queryKey: ['home-templates'],
  queryFn: () => listTemplates(),
})

const { data: testimonials } = useQuery({
  queryKey: ['home-testimonials'],
  queryFn: listTestimonials,
})

const { data: cliparts } = useQuery({
  queryKey: ['home-cliparts'],
  queryFn: () => listCliparts(),
})

/** 首页滚动展示的文案。 */
const marquee = computed(() => [
  t('home.marqueePrinted'),
  t('home.marqueeNoMinimums'),
  t('home.marqueeShips'),
  t('home.marqueeDesigned'),
  t('home.marqueeOrganic'),
  t('home.marqueeSmallBatches'),
])

/** 首页展示的使用步骤。 */
const steps = computed(() => [
  {
    icon: Layers,
    title: t('home.step1Title'),
    copy: t('home.step1Body'),
  },
  {
    icon: Sparkles,
    title: t('home.step2Title'),
    copy: t('home.step2Body'),
  },
  {
    icon: Truck,
    title: t('home.step3Title'),
    copy: t('home.step3Body'),
  },
])
</script>

<template>
  <div>
    <!-- 主视觉 -->
    <section class="page-shell pt-10 pb-14 sm:pt-16 lg:pt-20 lg:pb-24">
      <div class="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">
        <div class="animate-fade-up">
          <div class="flex items-center gap-3">
            <span class="relative flex size-2">
              <span
                class="absolute inline-flex size-full animate-ping rounded-full bg-brand-500 opacity-60"
              />
              <span class="relative inline-flex size-2 rounded-full bg-brand-500" />
            </span>
            <span class="eyebrow">{{ t('home.eyebrow') }}</span>
          </div>

          <h1
            class="mt-6 font-display text-[clamp(3.2rem,7vw,6.2rem)] leading-[0.92] font-semibold tracking-[-0.04em] text-ink"
          >
            {{ t('home.titleLine1') }}
            <span class="block text-brand-500 italic">{{ t('home.titleLine2') }}</span>
            <span class="block">{{ t('home.titleLine3') }}</span>
          </h1>

          <p class="mt-7 max-w-md text-base leading-relaxed text-ink-soft">
            {{ t('home.intro') }}
          </p>

          <div class="mt-8 flex flex-col gap-3 sm:flex-row">
            <RouterLink to="/studio">
              <Button size="lg" block>
                {{ t('home.startDesigning') }}
                <ArrowRight class="size-4" aria-hidden="true" />
              </Button>
            </RouterLink>
            <RouterLink to="/products">
              <Button variant="outline" size="lg" block>{{ t('home.shopBlanks') }}</Button>
            </RouterLink>
          </div>

          <div class="mt-9 flex items-center gap-4">
            <div class="flex -space-x-2">
              <span
                v-for="(item, index) in [
                  { initials: 'MC', color: '#f6dcd3' },
                  { initials: 'JB', color: '#dfe5d3' },
                  { initials: 'PN', color: '#dbe8f2' },
                  { initials: 'LO', color: '#f7e3b8' },
                ]"
                :key="item.initials"
                class="grid size-9 place-items-center rounded-full border-2 border-paper text-[10px] font-bold text-ink"
                :style="{ backgroundColor: item.color, zIndex: 4 - index }"
              >
                {{ item.initials }}
              </span>
            </div>
            <div>
              <div class="flex items-center gap-1">
                <Star
                  v-for="index in 5"
                  :key="index"
                  class="size-3.5 fill-brand-500 text-brand-500"
                  aria-hidden="true"
                />
                <span class="ml-1 text-xs font-bold text-ink">4.9</span>
              </div>
              <p class="mt-0.5 text-[11px] text-ink-muted">{{ t('home.ratingMakers') }}</p>
            </div>
          </div>
        </div>

        <div class="relative mx-auto w-full max-w-md animate-fade-up lg:max-w-none">
          <div
            class="absolute -inset-3 rotate-[4deg] rounded-[3rem] bg-lime/70"
            aria-hidden="true"
          />
          <div class="relative overflow-hidden rounded-[2.6rem] bg-blush p-4 sm:p-6">
            <div class="relative overflow-hidden rounded-[1.9rem] bg-[#efe9df]">
              <img
                src="/products/tee-classic-front.png"
                :alt="t('home.imageAlt')"
                class="w-full"
                fetchpriority="high"
              />
              <div
                class="absolute text-center font-poster leading-[0.85] tracking-[0.02em] text-brand-500 uppercase"
                style="left: 33%; top: 27%; width: 34%; font-size: clamp(10px, 2.1vw, 20px)"
              >
                <span class="block">Make</span>
                <span class="block text-ink italic">it</span>
                <span class="block">yours</span>
                <span class="mt-1 block text-[0.45em] tracking-[0.3em] text-ink/60">Est. 2026</span>
              </div>
            </div>

            <div
              class="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-cream/90 px-4 py-3 backdrop-blur"
            >
              <div>
                <p class="text-[9px] font-bold tracking-[0.16em] text-ink-muted uppercase">
                  {{ t('home.yourProduct') }}
                </p>
                <p class="text-sm font-semibold text-ink">{{ t('home.classicTee') }}</p>
              </div>
              <Button size="sm" variant="dark" @click="$router.push('/studio')">{{
                t('home.customize')
              }}</Button>
            </div>
          </div>

          <div
            class="absolute -top-5 -right-3 rotate-6 rounded-2xl border border-line bg-cream px-4 py-3 shadow-soft sm:-right-6"
          >
            <div class="flex items-center gap-2">
              <Clock3 class="size-4 text-brand-500" aria-hidden="true" />
              <div>
                <p class="text-[9px] font-bold tracking-[0.14em] text-ink-muted uppercase">
                  {{ t('home.turnaround') }}
                </p>
                <p class="text-xs font-semibold text-ink">{{ t('home.businessDays') }}</p>
              </div>
            </div>
          </div>

          <div
            class="absolute -bottom-7 -left-2 -rotate-3 rounded-2xl border border-line bg-cream px-4 py-3 shadow-soft sm:-left-6"
          >
            <div class="flex items-center gap-2">
              <span class="grid size-8 place-items-center rounded-full bg-lime">
                <Check class="size-4 text-ink" aria-hidden="true" />
              </span>
              <div>
                <p class="text-[9px] font-bold tracking-[0.14em] text-ink-muted uppercase">
                  {{ t('home.noMinimums') }}
                </p>
                <p class="text-xs font-semibold text-ink">{{ t('home.oneIsReal') }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 滚动展示 -->
    <section
      class="overflow-hidden border-y border-ink/10 bg-ink py-4 text-paper"
      aria-hidden="true"
    >
      <div class="flex w-max animate-marquee items-center">
        <div v-for="group in 2" :key="group" class="flex items-center">
          <span
            v-for="phrase in marquee"
            :key="`${group}-${phrase}`"
            class="flex items-center gap-8 px-6 text-xs font-bold tracking-[0.2em] whitespace-nowrap"
          >
            {{ phrase }}
            <span class="size-1.5 rounded-full bg-brand-500" />
          </span>
        </div>
      </div>
    </section>

    <!-- 分类 -->
    <section class="page-shell py-16 lg:py-24">
      <div class="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p class="eyebrow">{{ t('home.categoriesEyebrow') }}</p>
          <h2
            class="mt-3 max-w-lg font-display text-4xl leading-[1.02] font-semibold tracking-tight sm:text-5xl"
          >
            {{ t('home.categoriesTitle') }}
          </h2>
        </div>
        <RouterLink
          to="/products"
          class="link-underline inline-flex items-center gap-1.5 text-sm font-semibold text-ink"
        >
          {{ t('home.allProducts') }}
          <ArrowUpRight class="size-4" aria-hidden="true" />
        </RouterLink>
      </div>

      <div class="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <template v-if="categoriesPending">
          <Skeleton v-for="index in 4" :key="index" class="min-h-52 rounded-3xl" />
        </template>
        <CategoryCard
          v-for="(category, index) in (categories ?? []).filter((item) => item.featured)"
          :key="category.id"
          :category="category"
          :index="index"
        />
      </div>
    </section>

    <!-- 精选商品 -->
    <section class="page-shell pb-16 lg:pb-24">
      <div class="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p class="eyebrow">{{ t('home.featuredEyebrow') }}</p>
          <h2
            class="mt-3 font-display text-4xl leading-[1.02] font-semibold tracking-tight sm:text-5xl"
          >
            {{ t('home.featuredTitle') }}
          </h2>
        </div>
        <div class="flex items-center gap-4">
          <Badge tone="outline">{{
            t('home.pieces', { count: featured?.items.length ?? 0 })
          }}</Badge>
          <RouterLink
            to="/products"
            class="link-underline inline-flex items-center gap-1.5 text-sm font-semibold text-ink"
          >
            {{ t('common.shopAll') }}
            <ArrowUpRight class="size-4" aria-hidden="true" />
          </RouterLink>
        </div>
      </div>

      <div class="mt-9 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 lg:gap-x-5">
        <template v-if="featuredPending">
          <div v-for="index in 4" :key="index" class="space-y-3">
            <Skeleton class="aspect-[4/5] rounded-3xl" />
            <Skeleton class="h-4 w-2/3" />
            <Skeleton class="h-3 w-1/2" />
          </div>
        </template>
        <ProductCard
          v-for="product in featured?.items ?? []"
          :key="product.id"
          :product="product"
        />
      </div>
    </section>

    <!-- 使用流程 -->
    <section class="page-shell py-4 lg:py-8">
      <div class="overflow-hidden rounded-[2.5rem] border border-line bg-cream">
        <div class="grid lg:grid-cols-[0.9fr_1.1fr]">
          <div class="relative flex flex-col justify-between bg-sage/60 p-8 sm:p-12">
            <div>
              <p class="eyebrow">{{ t('home.howEyebrow') }}</p>
              <h2
                class="mt-4 max-w-sm font-display text-4xl leading-[1.02] font-semibold tracking-tight sm:text-5xl"
              >
                {{ t('home.howTitle') }}
              </h2>
              <p class="mt-5 max-w-sm text-sm leading-relaxed text-ink-soft">
                {{ t('home.howBody') }}
              </p>
            </div>
            <RouterLink to="/studio" class="mt-10 inline-flex">
              <Button variant="dark">
                {{ t('home.openStudio') }}
                <ArrowUpRight class="size-4" aria-hidden="true" />
              </Button>
            </RouterLink>
          </div>

          <div class="divide-y divide-line">
            <div
              v-for="(step, index) in steps"
              :key="step.title"
              class="flex gap-5 p-8 sm:gap-7 sm:p-10"
            >
              <span class="font-display text-3xl font-semibold text-ink/20 sm:text-4xl">
                {{ String(index + 1).padStart(2, '0') }}
              </span>
              <div>
                <div class="flex items-center gap-2">
                  <component :is="step.icon" class="size-4 text-brand-500" aria-hidden="true" />
                  <h3 class="text-base font-semibold text-ink">{{ step.title }}</h3>
                </div>
                <p class="mt-2 max-w-md text-sm leading-relaxed text-ink-muted">{{ step.copy }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 模板 -->
    <section class="page-shell py-16 lg:py-24">
      <div
        class="overflow-hidden rounded-[2.5rem] bg-ink px-6 py-10 text-paper sm:px-10 lg:px-14 lg:py-14"
      >
        <div class="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p class="eyebrow text-paper/50">{{ t('home.templatesEyebrow') }}</p>
            <h2
              class="mt-3 max-w-xl font-display text-4xl leading-[1.02] font-semibold tracking-tight sm:text-5xl"
            >
              {{ t('home.templatesTitle') }}
            </h2>
          </div>
          <RouterLink to="/studio">
            <Button variant="lime">
              {{ t('home.browseStudio') }}
              <ArrowUpRight class="size-4" aria-hidden="true" />
            </Button>
          </RouterLink>
        </div>

        <div class="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <RouterLink
            v-for="template in (templates ?? []).filter((item) => item.featured).slice(0, 4)"
            :key="template.id"
            to="/studio"
            class="group"
          >
            <TemplatePreview
              :template="template"
              :cliparts="cliparts ?? []"
              class="aspect-square w-full transition-transform duration-500 group-hover:-translate-y-1"
            />
            <div class="mt-3 flex items-center justify-between">
              <p class="text-sm font-semibold text-paper">{{ template.name }}</p>
              <ArrowUpRight class="size-4 text-paper/40" aria-hidden="true" />
            </div>
            <p class="mt-0.5 text-xs text-paper/40">{{ template.description }}</p>
          </RouterLink>
        </div>

        <div
          class="mt-12 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-paper/10 pt-6 text-[11px] font-semibold tracking-[0.12em] text-paper/50 uppercase"
        >
          <span class="inline-flex items-center gap-2"
            ><RotateCcw class="size-3.5" /> {{ t('home.trustReturns') }}</span
          >
          <span class="inline-flex items-center gap-2"
            ><Truck class="size-3.5" /> {{ t('home.trustShipping') }}</span
          >
          <span class="inline-flex items-center gap-2"
            ><Star class="size-3.5" /> {{ t('home.trustRating') }}</span
          >
        </div>
      </div>
    </section>

    <!-- 用户评价 -->
    <section class="page-shell pb-8 lg:pb-12">
      <div class="grid gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
        <div>
          <p class="eyebrow">{{ t('home.testimonialsEyebrow') }}</p>
          <h2
            class="mt-3 font-display text-4xl leading-[1.02] font-semibold tracking-tight sm:text-5xl"
          >
            {{ t('home.testimonialsTitle') }}
          </h2>
          <p class="mt-5 max-w-xs text-sm leading-relaxed text-ink-muted">
            {{ t('home.testimonialsBody') }}
          </p>
          <RouterLink to="/products" class="mt-6 inline-flex">
            <Button variant="outline" size="sm">
              {{ t('home.shopWhatTheyMade') }}
              <ArrowRight class="size-4" aria-hidden="true" />
            </Button>
          </RouterLink>
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <TestimonialCard
            v-for="testimonial in testimonials ?? []"
            :key="testimonial.id"
            :testimonial="testimonial"
          />
        </div>
      </div>
    </section>
  </div>
</template>
