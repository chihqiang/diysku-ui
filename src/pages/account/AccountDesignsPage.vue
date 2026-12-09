/** 账户中的设计管理页面。 */
<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { ArrowUpRight, Palette, Search, Trash2, X } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import Badge from '@/components/ui/Badge.vue'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/ui/EmptyState.vue'
import Modal from '@/components/ui/Modal.vue'
import Select from '@/components/ui/Select.vue'
import Skeleton from '@/components/ui/Skeleton.vue'
import { deleteDesign, listDesigns } from '@/services/design-storage'
import { listProducts } from '@/services/catalog.service'
import { DesignStatus, ProductStatus, type Design } from '@/types'
import { formatDate } from '@/utils/date'
import { useLabels } from '@/composables/useLabels'

const queryClient = useQueryClient()
const { t } = useI18n()
const labels = useLabels()
const search = ref('')
const productFilter = ref('all')
const statusFilter = ref('all')
const sort = ref('updated')
const deleteTarget = ref<Design | null>(null)
const confirmOpen = ref(false)

const { data: designs, isPending } = useQuery({
  queryKey: ['account-designs'],
  queryFn: listDesigns,
})

const { data: productList } = useQuery({
  queryKey: ['account-designs-products'],
  queryFn: () => listProducts({ pageSize: 100, status: ProductStatus.Active }),
})

/** 商品 ID 到商品详情的映射。 */
const productMap = computed(
  () => new Map((productList.value?.items ?? []).map((product) => [product.id, product])),
)

/** 商品下拉选项。 */
const productOptions = computed(() => [
  { value: 'all', label: t('accountDesigns.allProducts') },
  ...(productList.value?.items ?? []).map((product) => ({
    value: product.id,
    label: product.name,
  })),
])

/** 设计状态选项。 */
const statusOptions = computed(() => [
  { value: 'all', label: t('accountDesigns.allStatuses') },
  ...Object.values(DesignStatus).map((status) => ({
    value: status,
    label: labels.designStatus(status),
  })),
])

/** 设计排序选项。 */
const sortOptions = computed(() => [
  { value: 'updated', label: t('accountDesigns.sortUpdated') },
  { value: 'created', label: t('accountDesigns.sortCreated') },
  { value: 'name', label: t('accountDesigns.sortName') },
])

/** 按搜索、商品、状态与排序条件过滤后的设计列表。 */
const filteredDesigns = computed(() => {
  const query = search.value.trim().toLowerCase()
  const result = (designs.value ?? []).filter((design) => {
    if (query && !design.name.toLowerCase().includes(query)) return false
    if (productFilter.value !== 'all' && design.productId !== productFilter.value) return false
    if (statusFilter.value !== 'all' && design.status !== statusFilter.value) return false
    return true
  })
  return [...result].sort((a, b) => {
    if (sort.value === 'created') return b.createdAt.localeCompare(a.createdAt)
    if (sort.value === 'name') return a.name.localeCompare(b.name)
    return b.updatedAt.localeCompare(a.updatedAt)
  })
})

/** 当前是否存在筛选条件。 */
const hasFilters = computed(
  () =>
    Boolean(search.value.trim()) || productFilter.value !== 'all' || statusFilter.value !== 'all',
)

/**
 * 清除当前的筛选条件。
 */
function clearFilters(): void {
  search.value = ''
  productFilter.value = 'all'
  statusFilter.value = 'all'
}

/**
 * 按设计关联的商品返回名称。
 */
function productName(design: Design): string {
  const product = productMap.value.get(design.productId)
  return product ? product.name : design.productId
}

/**
 * 按设计关联的商品返回访问别名。
 */
function productSlug(design: Design): string {
  return productMap.value.get(design.productId)?.slug ?? design.productId
}

const removeMutation = useMutation({
  mutationFn: (id: string) => deleteDesign(id),
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['account-designs'] })
    toast.success(t('accountDesigns.deleted'))
    confirmOpen.value = false
    deleteTarget.value = null
  },
  onError: () => toast.error(t('accountDesigns.deleteError')),
})

/**
 * 打开删除确认对话框。
 */
function askDelete(design: Design): void {
  deleteTarget.value = design
  confirmOpen.value = true
}

/**
 * 确认并执行删除操作。
 */
function confirmDelete(): void {
  if (deleteTarget.value) removeMutation.mutate(deleteTarget.value.id)
}
</script>

<template>
  <div>
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">{{ t('accountDesigns.eyebrow') }}</p>
        <h1 class="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          {{ t('accountDesigns.title') }}
        </h1>
        <p class="mt-2 text-sm text-ink-muted">
          {{ t('accountDesigns.intro') }}
        </p>
      </div>
      <RouterLink to="/studio">
        <Button variant="dark">{{ t('accountDesigns.newDesign') }}</Button>
      </RouterLink>
    </div>

    <div class="mt-7 rounded-2xl border border-line bg-cream p-3 sm:p-4">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div class="relative min-w-0 flex-1">
          <Search
            class="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            v-model="search"
            type="search"
            :placeholder="t('accountDesigns.searchPlaceholder')"
            :aria-label="t('accountDesigns.searchPlaceholder')"
            class="h-10 w-full rounded-xl border border-line bg-paper pr-9 pl-9 text-xs text-ink placeholder:text-ink-muted focus:border-ink/40 focus:outline-none"
          />
          <button
            v-if="search"
            type="button"
            class="absolute top-1/2 right-2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-ink-muted hover:bg-ink/5"
            :aria-label="t('common.clear')"
            @click="search = ''"
          >
            <X class="size-3.5" aria-hidden="true" />
          </button>
        </div>
        <div class="grid gap-2 sm:grid-cols-3">
          <Select v-model="productFilter" :options="productOptions" class="h-10 text-xs" />
          <Select v-model="statusFilter" :options="statusOptions" class="h-10 text-xs" />
          <Select v-model="sort" :options="sortOptions" class="h-10 text-xs" />
        </div>
      </div>
      <div class="mt-2 flex items-center justify-between gap-3">
        <p class="text-[10px] text-ink-muted">
          {{ t('accountDesigns.matches', { count: filteredDesigns.length }) }}
        </p>
        <button
          v-if="hasFilters"
          type="button"
          class="text-[10px] font-semibold text-ink underline underline-offset-2 hover:text-brand-600"
          @click="clearFilters"
        >
          {{ t('accountDesigns.clearFilters') }}
        </button>
      </div>
    </div>

    <div v-if="isPending" class="mt-7 grid gap-4 sm:grid-cols-2">
      <Skeleton v-for="index in 4" :key="index" class="h-64 rounded-3xl" />
    </div>

    <div v-else-if="filteredDesigns.length" class="mt-7 grid gap-4 sm:grid-cols-2">
      <article
        v-for="design in filteredDesigns"
        :key="design.id"
        class="group overflow-hidden rounded-3xl border border-line bg-cream"
      >
        <RouterLink
          :to="{
            name: 'studio',
            params: { slug: productSlug(design) },
            query: { design: design.id },
          }"
          class="relative block aspect-[4/3] overflow-hidden bg-[#efe9df]"
        >
          <img
            :src="design.thumbnail"
            :alt="design.name"
            class="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          <div class="absolute top-3 left-3">
            <Badge tone="dark" class="bg-ink/80 text-paper backdrop-blur">{{
              labels.designStatus(design.status)
            }}</Badge>
          </div>
        </RouterLink>

        <div class="flex items-start justify-between gap-3 p-4">
          <div class="min-w-0">
            <p class="truncate text-sm font-semibold text-ink">{{ design.name }}</p>
            <p class="mt-0.5 truncate text-[11px] text-ink-muted">{{ productName(design) }}</p>
            <p class="mt-0.5 text-[11px] text-ink-muted">
              {{ t('accountDesigns.updated', { date: formatDate(design.updatedAt) }) }}
            </p>
          </div>
          <div class="flex shrink-0 items-center gap-1">
            <RouterLink
              :to="{
                name: 'studio',
                params: { slug: productSlug(design) },
                query: { design: design.id },
              }"
            >
              <Button size="iconSm" variant="ghost" :aria-label="t('accountDesigns.open')">
                <ArrowUpRight class="size-4" aria-hidden="true" />
              </Button>
            </RouterLink>
            <Button
              size="iconSm"
              variant="ghost"
              :aria-label="t('accountDesigns.delete')"
              class="text-ink-muted hover:text-red-600"
              @click="askDelete(design)"
            >
              <Trash2 class="size-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </article>
    </div>

    <EmptyState
      v-else-if="hasFilters"
      class="mt-7 rounded-3xl border border-line bg-cream"
      :title="t('accountDesigns.noMatchesTitle')"
      :description="t('accountDesigns.noMatchesBody')"
    >
      <template #icon>
        <Search class="size-7" aria-hidden="true" />
      </template>
      <template #action>
        <Button @click="clearFilters">{{ t('accountDesigns.clearFilters') }}</Button>
      </template>
    </EmptyState>

    <EmptyState
      v-else
      class="mt-7 rounded-3xl border border-line bg-cream"
      :title="t('accountDesigns.emptyTitle')"
      :description="t('accountDesigns.emptyBody')"
    >
      <template #icon>
        <Palette class="size-7" aria-hidden="true" />
      </template>
      <template #action>
        <RouterLink to="/studio"
          ><Button>{{ t('accountDesigns.openStudio') }}</Button></RouterLink
        >
      </template>
    </EmptyState>

    <Modal
      v-model:open="confirmOpen"
      :title="t('accountDesigns.deleteTitle')"
      :description="t('accountDesigns.deleteBody', { name: deleteTarget?.name ?? '' })"
    >
      <div class="flex justify-end gap-2">
        <Button variant="ghost" @click="confirmOpen = false">{{
          t('accountDesigns.keepIt')
        }}</Button>
        <Button
          variant="primary"
          class="!bg-red-600 hover:!bg-red-700"
          :loading="removeMutation.isPending.value"
          @click="confirmDelete"
        >
          {{ t('accountDesigns.deleteConfirm') }}
        </Button>
      </div>
    </Modal>
  </div>
</template>
