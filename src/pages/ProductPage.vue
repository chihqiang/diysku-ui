/** 商品详情页面。 */
<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query'
import {
  ArrowRight,
  Check,
  ChevronDown,
  Heart,
  Package,
  RotateCcw,
  Ruler,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import ProductCard from '@/components/shop/ProductCard.vue'
import Badge from '@/components/ui/Badge.vue'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/ui/EmptyState.vue'
import Price from '@/components/ui/Price.vue'
import QuantityStepper from '@/components/ui/QuantityStepper.vue'
import RatingStars from '@/components/ui/RatingStars.vue'
import Skeleton from '@/components/ui/Skeleton.vue'
import { getProductBySlug, getRelatedProducts } from '@/services/catalog.service'
import { useCartStore } from '@/stores/cart'
import { useUiStore } from '@/stores/ui'
import { Currency, ProductOptionType } from '@/types'
import { useLabels } from '@/composables/useLabels'
import {
  calculateUnitPrice,
  findVariant,
  getDefaultOptions,
  getOptionSelection,
} from '@/utils/pricing'
import { formatMoney } from '@/utils/money'

const route = useRoute()
const router = useRouter()
const cart = useCartStore()
const ui = useUiStore()
const { t } = useI18n()
const labels = useLabels()

/** URL 中的商品标识。 */
const slug = computed(() => String(route.params.slug ?? ''))
const activeStageId = ref('')
const selection = ref<Record<string, string>>({})
const printingIds = ref<string[]>([])
const quantity = ref(1)

const { data: product, isPending } = useQuery({
  queryKey: computed(() => ['product', slug.value]),
  queryFn: () => getProductBySlug(slug.value),
  enabled: computed(() => Boolean(slug.value)),
})

const { data: related } = useQuery({
  queryKey: computed(() => ['related-products', slug.value]),
  queryFn: () => getRelatedProducts(product.value!, 4),
  enabled: computed(() => Boolean(product.value)),
})

/**
 * 商品加载后初始化默认规格、工艺与步骤，并同步 URL 查询参数。
 */
watch(
  product,
  (value) => {
    if (!value) return
    selection.value = getDefaultOptions(value)
    printingIds.value = value.printings[0] ? [value.printings[0].id] : []
    activeStageId.value = value.stages[0]?.id ?? ''
    quantity.value = 1

    for (const option of value.options) {
      const fromQuery = route.query[option.id]
      if (typeof fromQuery === 'string' && option.values.some((item) => item.id === fromQuery)) {
        selection.value[option.id] = fromQuery
      }
    }
  },
  { immediate: true },
)

/** 当前激活的设计步骤。 */
const activeStage = computed(
  () =>
    product.value?.stages.find((stage) => stage.id === activeStageId.value) ??
    product.value?.stages[0],
)

/** 当前选中的商品规格。 */
const optionsSelection = computed(() =>
  product.value ? getOptionSelection(product.value, selection.value) : [],
)

/** 当前选中的商品变体。 */
const selectedVariant = computed(() =>
  product.value ? findVariant(product.value, selection.value) : undefined,
)

/** 当前选中的变体是否无货。 */
const variantUnavailable = computed(() =>
  Boolean(selectedVariant.value && !selectedVariant.value.available),
)

/** 当前商品单价。 */
const unitPrice = computed(() =>
  product.value
    ? calculateUnitPrice(
        product.value,
        optionsSelection.value,
        printingIds.value,
        0,
        quantity.value,
      )
    : 0,
)

/** 当前选中的商品套餐。 */
const activePackage = computed(() =>
  product.value?.packages?.find((item) => item.quantity === quantity.value),
)

/** 当前选中的印刷工艺。 */
const selectedPrintings = computed(() =>
  (product.value?.printings ?? []).filter((printing) => printingIds.value.includes(printing.id)),
)

/**
 * 切换印刷工艺的选中状态。
 */
function togglePrinting(id: string): void {
  const selected = printingIds.value.includes(id)
  if (selected && printingIds.value.length === 1) return
  printingIds.value = selected
    ? printingIds.value.filter((item) => item !== id)
    : [...printingIds.value, id]
}

/**
 * 选择商品的规格取值。
 */
function selectOption(optionId: string, valueId: string): void {
  selection.value = { ...selection.value, [optionId]: valueId }
}

/**
 * 把当前商品配置加入购物袋。
 */
function addToBag(): void {
  if (!product.value || variantUnavailable.value) return
  cart.addItem({
    product: product.value,
    selection: selection.value,
    printingIds: printingIds.value,
    quantity: quantity.value,
  })
  ui.openCart()
  toast.success(t('toast.addedToBag'), {
    description: t('toast.addedToBagBody', {
      name: product.value.name,
      quantity: quantity.value,
      price: formatMoney(unitPrice.value, Currency.USD),
    }),
  })
}

/**
 * 进入当前商品的定制工作室。
 */
function customize(): void {
  if (!product.value || variantUnavailable.value) return
  void router.push({
    name: 'studio',
    params: { slug: product.value.slug },
    query: {
      ...selection.value,
      printing: printingIds.value.join(','),
    },
  })
}
</script>

<template>
  <div class="page-shell py-8 lg:py-12">
    <nav
      class="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-muted"
      :aria-label="t('nav.main')"
    >
      <RouterLink to="/" class="hover:text-ink">{{ t('common.home') }}</RouterLink>
      <span aria-hidden="true">/</span>
      <RouterLink to="/products" class="hover:text-ink">{{ t('common.shop') }}</RouterLink>
      <template v-if="product">
        <span aria-hidden="true">/</span>
        <span class="text-ink">{{ product.name }}</span>
      </template>
    </nav>

    <div v-if="isPending" class="mt-8 grid gap-10 lg:grid-cols-2">
      <Skeleton class="aspect-[4/5] rounded-[2.5rem]" />
      <div class="space-y-4 pt-4">
        <Skeleton class="h-3 w-24" />
        <Skeleton class="h-12 w-3/4" />
        <Skeleton class="h-4 w-1/2" />
        <Skeleton class="h-24 w-full" />
        <Skeleton class="h-12 w-40" />
      </div>
    </div>

    <EmptyState
      v-else-if="!product"
      class="mt-16"
      :title="t('product.notFoundTitle')"
      :description="t('product.notFoundBody')"
    >
      <template #action>
        <RouterLink to="/products"
          ><Button>{{ t('common.shopAll') }}</Button></RouterLink
        >
      </template>
    </EmptyState>

    <template v-else>
      <div class="mt-6 grid gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16">
        <!-- 图片展示 -->
        <div class="lg:sticky lg:top-24 lg:self-start">
          <div class="relative overflow-hidden rounded-[2.5rem] border border-line bg-[#efe9df]">
            <img
              :src="activeStage?.imageUrl"
              :alt="`${product.name} ${activeStage ? labels.stageName(activeStage) : ''} mockup`"
              class="aspect-[4/5] w-full object-cover"
            />
            <div class="absolute top-4 left-4 flex flex-col gap-2">
              <Badge tone="brand">{{ labels.availability(product.availability) }}</Badge>
              <Badge v-if="product.compareAtPrice" tone="dark" class="bg-ink text-paper">
                {{
                  t('product.saveAmount', {
                    amount: formatMoney(product.compareAtPrice - product.basePrice, Currency.USD),
                  })
                }}
              </Badge>
            </div>
            <div
              class="absolute right-4 bottom-4 inline-flex items-center gap-2 rounded-full bg-cream/90 px-3 py-2 text-[10px] font-bold tracking-[0.12em] text-ink uppercase backdrop-blur"
            >
              <Sparkles class="size-3.5 text-brand-500" aria-hidden="true" />
              {{ t('product.livePreview') }}
            </div>
          </div>

          <div v-if="product.stages.length > 1" class="mt-3 flex gap-2.5">
            <button
              v-for="stage in product.stages"
              :key="stage.id"
              type="button"
              :class="[
                'relative overflow-hidden rounded-2xl border-2 bg-[#efe9df] transition-colors',
                activeStage?.id === stage.id
                  ? 'border-ink'
                  : 'border-transparent hover:border-line',
              ]"
              :aria-label="t('product.viewStage', { stage: labels.stageName(stage) })"
              :aria-pressed="activeStage?.id === stage.id"
              @click="activeStageId = stage.id"
            >
              <img :src="stage.imageUrl" :alt="stage.name" class="size-20 object-cover" />
              <span
                class="absolute inset-x-0 bottom-0 bg-ink/70 py-0.5 text-[9px] font-bold tracking-wide text-white uppercase"
              >
                {{ labels.stageName(stage) }}
              </span>
            </button>
          </div>

          <div class="mt-4 grid grid-cols-3 gap-2.5 text-center">
            <div class="rounded-2xl border border-line bg-cream px-2 py-3">
              <Ruler class="mx-auto size-4 text-brand-500" aria-hidden="true" />
              <p class="mt-1.5 text-[10px] font-semibold text-ink">{{ t('product.trueToSize') }}</p>
            </div>
            <div class="rounded-2xl border border-line bg-cream px-2 py-3">
              <Truck class="mx-auto size-4 text-brand-500" aria-hidden="true" />
              <p class="mt-1.5 text-[10px] font-semibold text-ink">{{ t('product.shipsIn') }}</p>
            </div>
            <div class="rounded-2xl border border-line bg-cream px-2 py-3">
              <RotateCcw class="mx-auto size-4 text-brand-500" aria-hidden="true" />
              <p class="mt-1.5 text-[10px] font-semibold text-ink">{{ t('product.returns') }}</p>
            </div>
          </div>
        </div>

        <!-- 详情 -->
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <Badge tone="outline">{{
              product.tags[0] ? product.tags[0] : t('product.madeToOrder')
            }}</Badge>
            <span class="text-[11px] text-ink-muted">{{
              t('product.sku', {
                sku: selectedVariant?.sku ?? product.id.replace('prod-', '').toUpperCase(),
              })
            }}</span>
          </div>

          <h1
            class="mt-4 font-display text-4xl leading-[1.02] font-semibold tracking-tight sm:text-5xl"
          >
            {{ product.name }}
          </h1>
          <p class="mt-2 text-base text-ink-soft">{{ product.tagline }}</p>

          <div class="mt-4 flex flex-wrap items-center gap-3">
            <RatingStars :rating="product.rating" :count="product.reviewCount" size="md" />
            <span class="h-3 w-px bg-line" aria-hidden="true" />
            <span class="text-xs text-ink-muted">{{
              t('product.sold', { count: product.soldCount.toLocaleString() })
            }}</span>
          </div>

          <div class="mt-6 flex items-end gap-3">
            <Price :amount="unitPrice" :compare-at="product.compareAtPrice" size="xl" />
            <span class="pb-1.5 text-[11px] text-ink-muted">{{ t('product.priceIncludes') }}</span>
          </div>

          <p class="mt-5 text-sm leading-relaxed text-ink-muted">
            {{ product.description }}
          </p>

          <div class="my-7 h-px bg-line" />

          <!-- 规格选项 -->
          <div v-for="option in product.options" :key="option.id" class="mb-6">
            <div class="flex items-center justify-between">
              <p class="text-xs font-bold tracking-[0.1em] text-ink uppercase">
                {{ labels.optionName(option.name) }}
              </p>
              <span class="text-[11px] text-ink-muted">
                {{ option.values.find((value) => value.id === selection[option.id])?.label ?? '' }}
              </span>
            </div>

            <div v-if="option.type === ProductOptionType.Color" class="mt-3 flex flex-wrap gap-2.5">
              <button
                v-for="value in option.values"
                :key="value.id"
                type="button"
                class="relative grid size-9 place-items-center rounded-full border-2 transition-all"
                :class="
                  selection[option.id] === value.id
                    ? 'border-ink'
                    : 'border-transparent hover:border-ink/20'
                "
                :aria-label="value.label"
                :aria-pressed="selection[option.id] === value.id"
                @click="selectOption(option.id, value.id)"
              >
                <span
                  class="size-6 rounded-full"
                  :style="{ backgroundColor: value.swatch ?? value.value }"
                />
                <Check
                  v-if="selection[option.id] === value.id"
                  class="absolute size-3 text-white mix-blend-difference"
                  aria-hidden="true"
                />
              </button>
            </div>

            <div v-else class="mt-3 flex flex-wrap gap-2">
              <button
                v-for="value in option.values"
                :key="value.id"
                type="button"
                class="rounded-full border px-4 py-2 text-xs font-semibold transition-colors"
                :class="
                  selection[option.id] === value.id
                    ? 'border-ink bg-ink text-paper'
                    : 'border-line bg-cream text-ink-soft hover:border-ink/30 hover:text-ink'
                "
                :aria-pressed="selection[option.id] === value.id"
                @click="selectOption(option.id, value.id)"
              >
                {{ value.label }}
                <span v-if="value.priceDelta > 0" class="ml-1 text-[10px] opacity-60">
                  +{{ formatMoney(value.priceDelta, Currency.USD) }}
                </span>
              </button>
            </div>
          </div>

          <p
            v-if="variantUnavailable"
            class="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800"
          >
            {{ t('product.variantUnavailable') }}
          </p>

          <div class="mb-6">
            <p class="mb-2 text-xs font-bold tracking-[0.1em] text-ink uppercase">
              {{ t('product.printMethod') }}
            </p>
            <div class="space-y-2">
              <button
                v-for="printing in product.printings"
                :key="printing.id"
                type="button"
                class="flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors"
                :class="
                  printingIds.includes(printing.id)
                    ? 'border-ink bg-ink text-paper'
                    : 'border-line bg-cream text-ink hover:border-ink/30'
                "
                :aria-pressed="printingIds.includes(printing.id)"
                @click="togglePrinting(printing.id)"
              >
                <span
                  class="grid size-4 shrink-0 place-items-center rounded border"
                  :class="
                    printingIds.includes(printing.id)
                      ? 'border-paper bg-paper text-ink'
                      : 'border-ink/25 text-transparent'
                  "
                >
                  <Check class="size-3" aria-hidden="true" />
                </span>
                <span class="min-w-0 flex-1">
                  <span class="block text-xs font-semibold">{{ printing.name }}</span>
                  <span
                    class="block text-[10px]"
                    :class="printingIds.includes(printing.id) ? 'text-paper/60' : 'text-ink-muted'"
                    >{{ printing.description }}</span
                  >
                </span>
                <span class="shrink-0 text-[10px] font-semibold">
                  {{
                    printing.price > 0
                      ? `+${formatMoney(printing.price, Currency.USD)}`
                      : t('common.free')
                  }}
                </span>
              </button>
            </div>
            <p
              v-if="selectedPrintings.length"
              class="mt-2 text-[10px] leading-relaxed text-ink-muted"
            >
              {{ t('product.printingSelected', { count: selectedPrintings.length }) }}
            </p>
          </div>

          <div v-if="product.packages?.length" class="mb-3 flex flex-wrap gap-1.5">
            <button
              v-for="pkg in product.packages"
              :key="pkg.id"
              type="button"
              class="rounded-full border px-3 py-1.5 text-[10px] font-semibold transition-colors"
              :class="
                activePackage?.id === pkg.id
                  ? 'border-ink bg-ink text-paper'
                  : 'border-line bg-cream text-ink-soft hover:border-ink/30'
              "
              @click="quantity = pkg.quantity"
            >
              {{ t('product.packageBundle', { count: pkg.quantity }) }} ·
              {{ formatMoney(pkg.totalPrice, Currency.USD) }}
            </button>
          </div>

          <div v-if="product.quantityTiers?.length" class="mb-3 flex flex-wrap gap-1.5">
            <span
              v-for="tier in product.quantityTiers"
              :key="tier.minQuantity"
              class="rounded-full bg-lime/40 px-3 py-1 text-[10px] font-semibold text-ink"
            >
              {{
                t('product.bulkTier', {
                  count: tier.minQuantity,
                  percent: tier.discountPercent,
                })
              }}
            </span>
          </div>

          <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
            <QuantityStepper v-model="quantity" :max="20" />
            <Button size="lg" class="flex-1" :disabled="variantUnavailable" @click="addToBag">
              <Package class="size-4" aria-hidden="true" />
              {{ t('product.addBlank') }}
            </Button>
          </div>

          <Button
            size="lg"
            variant="dark"
            block
            class="mt-3"
            :disabled="variantUnavailable"
            @click="customize"
          >
            <Sparkles class="size-4" aria-hidden="true" />
            {{ t('product.customize') }}
            <ArrowRight class="size-4" aria-hidden="true" />
          </Button>

          <div class="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-ink-muted">
            <span class="inline-flex items-center gap-1.5"
              ><ShieldCheck class="size-3.5 text-ink" /> {{ t('product.secureCheckout') }}</span
            >
            <span class="inline-flex items-center gap-1.5"
              ><Truck class="size-3.5 text-ink" /> {{ t('product.freeShippingOver') }}</span
            >
            <span class="inline-flex items-center gap-1.5"
              ><Heart class="size-3.5 text-ink" /> {{ t('product.printedWithCare') }}</span
            >
          </div>

          <!-- 折叠面板 -->
          <div class="mt-8 border-t border-line">
            <details class="group border-b border-line" open>
              <summary
                class="flex cursor-pointer list-none items-center justify-between py-4 text-sm font-semibold text-ink"
              >
                {{ t('product.detailsFit') }}
                <ChevronDown
                  class="size-4 transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <ul class="space-y-2 pb-5">
                <li
                  v-for="spec in product.specs"
                  :key="spec.label"
                  class="flex justify-between gap-4 text-xs"
                >
                  <span class="text-ink-muted">{{ spec.label }}</span>
                  <span class="text-right font-medium text-ink">{{ spec.value }}</span>
                </li>
              </ul>
            </details>

            <details class="group border-b border-line">
              <summary
                class="flex cursor-pointer list-none items-center justify-between py-4 text-sm font-semibold text-ink"
              >
                {{ t('product.printingCare') }}
                <ChevronDown
                  class="size-4 transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div class="space-y-2 pb-5 text-xs leading-relaxed text-ink-muted">
                <p
                  v-for="(paragraph, index) in t('product.printingCareBody').split('\n\n')"
                  :key="index"
                >
                  {{ paragraph }}
                </p>
              </div>
            </details>

            <details class="group border-b border-line">
              <summary
                class="flex cursor-pointer list-none items-center justify-between py-4 text-sm font-semibold text-ink"
              >
                {{ t('product.shippingReturns') }}
                <ChevronDown
                  class="size-4 transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div class="space-y-2 pb-5 text-xs leading-relaxed text-ink-muted">
                <p
                  v-for="(paragraph, index) in t('product.shippingReturnsBody').split('\n\n')"
                  :key="index"
                >
                  {{ paragraph }}
                </p>
              </div>
            </details>
          </div>
        </div>
      </div>

      <section class="mt-20 lg:mt-28">
        <div class="flex items-end justify-between gap-4">
          <div>
            <p class="eyebrow">{{ t('product.relatedEyebrow') }}</p>
            <h2 class="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              {{ t('product.relatedTitle') }}
            </h2>
          </div>
          <RouterLink
            to="/products"
            class="link-underline hidden text-sm font-semibold text-ink sm:inline"
          >
            {{ t('common.shopAll') }}
          </RouterLink>
        </div>
        <div class="mt-7 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4 lg:gap-x-5">
          <ProductCard v-for="item in related ?? []" :key="item.id" :product="item" />
        </div>
      </section>
    </template>
  </div>
</template>
