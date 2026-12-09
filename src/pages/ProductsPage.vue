/** 商品列表页面。 */
<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query'
import { useDebounce } from '@vueuse/core'
import { Search, SlidersHorizontal, X } from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'

import ProductCard from '@/components/shop/ProductCard.vue'
import Badge from '@/components/ui/Badge.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import Pagination from '@/components/ui/Pagination.vue'
import Select from '@/components/ui/Select.vue'
import Skeleton from '@/components/ui/Skeleton.vue'
import { listCategories, listProducts } from '@/services/catalog.service'
import { CategoryType, ProductSort } from '@/types'
import { cn } from '@/utils/cn'
import { useLabels } from '@/composables/useLabels'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const { categoryName } = useLabels()

/** URL 中的商品分类标识。 */
const categorySlug = computed(() =>
  typeof route.query.category === 'string' ? route.query.category : '',
)

/** URL 中的搜索关键词。 */
const searchQuery = computed(() => (typeof route.query.q === 'string' ? route.query.q : ''))

/** URL 中的排序方式。 */
const sortQuery = computed(() =>
  typeof route.query.sort === 'string' ? route.query.sort : ProductSort.Featured,
)

/** 当前页码。 */
const page = computed(() => Math.max(1, Number(route.query.page ?? 1)))

/** URL 中的商品合集标识。 */
const collection = computed(() =>
  typeof route.query.collection === 'string' ? route.query.collection : undefined,
)

const searchInput = ref(searchQuery.value)
const debouncedSearch = useDebounce(searchInput, 300)

/**
 * URL 搜索关键词变化时回填到本地输入框。
 */
watch(searchQuery, (value) => {
  searchInput.value = value
})

/**
 * 本地搜索关键词经防抖后同步到 URL 查询参数。
 */
watch(debouncedSearch, (value) => {
  const next = value.trim()
  if (next === searchQuery.value) return
  void updateQuery({ q: next || undefined })
})

const { data: categories } = useQuery({
  queryKey: ['product-categories'],
  queryFn: () => listCategories(CategoryType.Product),
})

const { data, isPending, isFetching } = useQuery({
  queryKey: computed(() => [
    'products',
    categorySlug.value,
    searchQuery.value,
    sortQuery.value,
    page.value,
    collection.value,
  ]),
  queryFn: () =>
    listProducts({
      categorySlug: categorySlug.value || undefined,
      search: searchQuery.value || undefined,
      sort: sortQuery.value,
      page: page.value,
      pageSize: 9,
      collection: collection.value,
    }),
})

/** 当前选中的商品分类。 */
const activeCategory = computed(() =>
  (categories.value ?? []).find((category) => category.slug === categorySlug.value),
)

/** 商品列表页标题。 */
const title = computed(() => {
  if (searchQuery.value) return t('products.titleResults', { query: searchQuery.value })
  if (activeCategory.value) return categoryName(activeCategory.value)
  if (collection.value === 'new') return t('products.titleNew')
  return t('products.titleAll')
})

/** 商品列表页副标题。 */
const subtitle = computed(() => {
  if (activeCategory.value) {
    return t('products.subtitleCategory', { category: categoryName(activeCategory.value) })
  }
  if (searchQuery.value) return t('products.subtitleResults')
  return t('products.subtitleAll')
})

/** 商品排序选项。 */
const sortOptions = computed(() => [
  { label: t('products.sortFeatured'), value: ProductSort.Featured },
  { label: t('products.sortNewest'), value: ProductSort.Newest },
  { label: t('products.sortBestSelling'), value: ProductSort.BestSelling },
  { label: t('products.sortPriceAsc'), value: ProductSort.PriceAsc },
  { label: t('products.sortPriceDesc'), value: ProductSort.PriceDesc },
])

/** 当前是否存在筛选条件。 */
const hasFilters = computed(() =>
  Boolean(categorySlug.value || searchQuery.value || collection.value || page.value > 1),
)

/**
 * 更新商品列表的查询参数。
 */
async function updateQuery(patch: Record<string, string | number | undefined>): Promise<void> {
  const query = { ...route.query, ...patch }
  for (const key of Object.keys(query)) {
    if (query[key] === undefined || query[key] === '') delete query[key]
  }
  query.page = patch.page ?? 1
  await router.push({ query })
}

/**
 * 跳转到指定页码。
 */
function setPage(next: number): void {
  void updateQuery({ page: next })
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

/**
 * 清除当前的筛选条件。
 */
function clearFilters(): void {
  searchInput.value = ''
  void router.push({ path: '/products' })
}
</script>

<template>
  <div class="page-shell py-10 lg:py-14">
    <div class="flex flex-wrap items-end justify-between gap-6">
      <div class="max-w-2xl">
        <p class="eyebrow">{{ t('products.eyebrow') }}</p>
        <h1
          class="mt-3 font-display text-4xl leading-[1.02] font-semibold tracking-tight sm:text-5xl"
        >
          {{ title }}
        </h1>
        <p class="mt-3 max-w-xl text-sm leading-relaxed text-ink-muted">{{ subtitle }}</p>
      </div>
      <div class="flex items-center gap-2">
        <Badge v-if="collection === 'new'" tone="brand">{{ t('products.newDrops') }}</Badge>
        <Badge tone="outline">{{ t('products.count', { count: data?.total ?? 0 }) }}</Badge>
      </div>
    </div>

    <!-- 筛选栏 -->
    <div
      class="sticky top-16 z-30 -mx-5 mt-8 border-y border-line bg-paper/95 px-5 py-3 backdrop-blur-xl sm:-mx-8 sm:px-8 lg:top-20 lg:mx-0 lg:rounded-2xl lg:border lg:px-4"
    >
      <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div class="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
          <button
            type="button"
            :class="
              cn(
                'shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors',
                !categorySlug
                  ? 'bg-ink text-paper'
                  : 'border border-line text-ink-soft hover:border-ink/30 hover:text-ink',
              )
            "
            @click="updateQuery({ category: undefined })"
          >
            {{ t('common.all') }}
          </button>
          <button
            v-for="category in categories ?? []"
            :key="category.id"
            type="button"
            :class="
              cn(
                'shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors',
                categorySlug === category.slug
                  ? 'bg-ink text-paper'
                  : 'border border-line text-ink-soft hover:border-ink/30 hover:text-ink',
              )
            "
            @click="updateQuery({ category: category.slug })"
          >
            {{ categoryName(category) }}
          </button>
        </div>

        <div class="flex items-center gap-2">
          <div class="relative flex-1 lg:w-56">
            <Search
              class="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              v-model="searchInput"
              type="search"
              :placeholder="t('products.searchPlaceholder')"
              class="h-9 w-full rounded-full border border-line bg-cream pr-8 pl-9 text-xs text-ink placeholder:text-ink-muted focus:border-ink/40 focus:outline-none"
            />
            <button
              v-if="searchInput"
              type="button"
              class="absolute top-1/2 right-2.5 grid size-5 -translate-y-1/2 place-items-center rounded-full text-ink-muted hover:bg-ink/5"
              :aria-label="t('search.clear')"
              @click="searchInput = ''"
            >
              <X class="size-3" aria-hidden="true" />
            </button>
          </div>

          <div class="hidden items-center gap-2 sm:flex">
            <SlidersHorizontal class="size-3.5 text-ink-muted" aria-hidden="true" />
            <Select
              :model-value="sortQuery"
              :options="sortOptions"
              class="h-9 w-44 rounded-full text-xs"
              @update:model-value="updateQuery({ sort: $event })"
            />
          </div>
        </div>
      </div>
    </div>

    <div class="mt-6 flex items-center justify-between">
      <p class="text-xs text-ink-muted">
        <template v-if="isPending">{{ t('common.loadingProducts') }}</template>
        <template v-else>
          {{ t('common.showingOf', { shown: data?.items.length ?? 0, total: data?.total ?? 0 }) }}
        </template>
      </p>
      <button
        v-if="hasFilters"
        type="button"
        class="text-xs font-semibold text-ink underline underline-offset-4 hover:text-brand-600"
        @click="clearFilters"
      >
        {{ t('products.clearFilters') }}
      </button>
    </div>

    <div
      class="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 transition-opacity sm:gap-x-5 lg:grid-cols-3"
      :class="{ 'pointer-events-none opacity-50': isFetching && !isPending }"
    >
      <template v-if="isPending">
        <div v-for="index in 6" :key="index" class="space-y-3">
          <Skeleton class="aspect-[4/5] rounded-3xl" />
          <Skeleton class="h-4 w-2/3" />
          <Skeleton class="h-3 w-1/2" />
        </div>
      </template>
      <template v-else>
        <ProductCard v-for="product in data?.items ?? []" :key="product.id" :product="product" />
      </template>
    </div>

    <EmptyState
      v-if="!isPending && !data?.items.length"
      class="mt-10"
      :title="t('products.emptyTitle')"
      :description="t('products.emptyBody')"
    >
      <template #action>
        <button
          type="button"
          class="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-paper"
          @click="clearFilters"
        >
          {{ t('products.browseEverything') }}
        </button>
      </template>
    </EmptyState>

    <div v-if="data && data.pageCount > 1" class="mt-14">
      <Pagination :page="data.page" :page-count="data.pageCount" @update:page="setPage" />
    </div>
  </div>
</template>
