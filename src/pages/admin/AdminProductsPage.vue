/** 后台商品管理页面。 */
<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { useDebounce } from '@vueuse/core'
import { Copy, Pencil, Plus, Search, Trash2 } from 'lucide-vue-next'
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import Badge from '@/components/ui/Badge.vue'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/ui/EmptyState.vue'
import Input from '@/components/ui/Input.vue'
import Label from '@/components/ui/Label.vue'
import Modal from '@/components/ui/Modal.vue'
import Select from '@/components/ui/Select.vue'
import Skeleton from '@/components/ui/Skeleton.vue'
import Switch from '@/components/ui/Switch.vue'
import Textarea from '@/components/ui/Textarea.vue'
import {
  createProduct,
  deleteProduct,
  duplicateProduct,
  listCategories,
  listProducts,
  updateProduct,
} from '@/services/catalog.service'
import type { Product } from '@/types'
import { CategoryType, Currency, ProductStatus } from '@/types'
import { formatMoney, parseMoneyInput } from '@/utils/money'
import { useLabels } from '@/composables/useLabels'

const queryClient = useQueryClient()
const { t } = useI18n()
const labels = useLabels()
const searchInput = ref('')
const debouncedSearch = useDebounce(searchInput, 300)
const statusFilter = ref<ProductStatus | 'all'>('all')
const formOpen = ref(false)
const editingId = ref<string | null>(null)
const deleteTarget = ref<Product | null>(null)
const deleteOpen = ref(false)

const form = reactive({
  name: '',
  slug: '',
  tagline: '',
  description: '',
  categoryId: '',
  price: '0.00',
  image: '/products/tee-classic-front.png',
  featured: false,
  status: ProductStatus.Draft,
})

const { data: categories } = useQuery({
  queryKey: ['admin-product-categories'],
  queryFn: () => listCategories(CategoryType.Product),
})

const { data, isPending } = useQuery({
  queryKey: computed(() => ['admin-products', debouncedSearch.value, statusFilter.value]),
  queryFn: () =>
    listProducts({
      search: debouncedSearch.value || undefined,
      status: statusFilter.value === 'all' ? 'all' : statusFilter.value,
      pageSize: 100,
    }),
})

/** 商品分类下拉选项。 */
const categoryOptions = computed(() =>
  (categories.value ?? []).map((category) => ({
    label: labels.categoryName(category),
    value: category.id,
  })),
)

/** 商品状态筛选选项。 */
const statusOptions = computed(() => [
  { label: t('admin.allStatuses'), value: 'all' },
  { label: t('status.product.active'), value: ProductStatus.Active },
  { label: t('status.product.draft'), value: ProductStatus.Draft },
  { label: t('status.product.archived'), value: ProductStatus.Archived },
])

/** 商品表单里的状态选项。 */
const formStatusOptions = computed(() => [
  { label: t('status.product.draft'), value: ProductStatus.Draft },
  { label: t('status.product.active'), value: ProductStatus.Active },
  { label: t('status.product.archived'), value: ProductStatus.Archived },
])

/**
 * 取分类的本地化名称。
 */
const categoryName = (id: string) => {
  const category = categories.value?.find((item) => item.id === id)
  return category ? labels.categoryName(category) : '—'
}

const saveMutation = useMutation({
  mutationFn: async () => {
    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim() || slugify(form.name),
      tagline: form.tagline.trim(),
      description: form.description.trim(),
      categoryId: form.categoryId,
      basePrice: parseMoneyInput(form.price),
      images: [form.image],
      featured: form.featured,
      status: form.status,
    }
    if (editingId.value) {
      return updateProduct(editingId.value, payload)
    }
    return createProduct(payload)
  },
  onSuccess: async () => {
    formOpen.value = false
    await invalidate()
    toast.success(editingId.value ? t('admin.productUpdated') : t('admin.productCreated'))
  },
  onError: () => toast.error(t('admin.productSaveError')),
})

const toggleMutation = useMutation({
  mutationFn: (product: Product) =>
    updateProduct(product.id, {
      status: product.status === ProductStatus.Active ? ProductStatus.Draft : ProductStatus.Active,
    }),
  onSuccess: async () => {
    await invalidate()
    toast.success(t('admin.statusUpdated'))
  },
})

const duplicateMutation = useMutation({
  mutationFn: (id: string) => duplicateProduct(id),
  onSuccess: async () => {
    await invalidate()
    toast.success(t('admin.productDuplicated'))
  },
})

const deleteMutation = useMutation({
  mutationFn: (id: string) => deleteProduct(id),
  onSuccess: async () => {
    deleteOpen.value = false
    deleteTarget.value = null
    await invalidate()
    toast.success(t('admin.productDeleted'))
  },
})

/**
 * 清除缓存并重新加载商品数据。
 */
async function invalidate(): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['admin-products'] }),
    queryClient.invalidateQueries({ queryKey: ['products'] }),
    queryClient.invalidateQueries({ queryKey: ['home-featured-products'] }),
    queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
  ])
}

/**
 * 把文本转换为 URL 友好的别名。
 */
function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/**
 * 新增商品时根据名称自动生成 URL 标识。
 */
watch(
  () => form.name,
  (name) => {
    if (!editingId.value) form.slug = slugify(name)
  },
)

/**
 * 清空商品编辑表单。
 */
function resetForm(): void {
  form.name = ''
  form.slug = ''
  form.tagline = ''
  form.description = ''
  form.categoryId = categories.value?.[0]?.id ?? ''
  form.price = '29.00'
  form.image = '/products/tee-classic-front.png'
  form.featured = false
  form.status = ProductStatus.Draft
}

/**
 * 打开新建商品表单。
 */
function openCreate(): void {
  editingId.value = null
  resetForm()
  formOpen.value = true
}

/**
 * 打开商品编辑表单。
 */
function openEdit(product: Product): void {
  editingId.value = product.id
  form.name = product.name
  form.slug = product.slug
  form.tagline = product.tagline
  form.description = product.description
  form.categoryId = product.categoryId
  form.price = (product.basePrice / 100).toFixed(2)
  form.image = product.images[0] ?? ''
  form.featured = product.featured
  form.status = product.status
  formOpen.value = true
}

/**
 * 打开删除确认对话框。
 */
function askDelete(product: Product): void {
  deleteTarget.value = product
  deleteOpen.value = true
}

/**
 * 应用订单状态筛选条件。
 */
function setStatusFilter(value: string | undefined): void {
  statusFilter.value = (value as ProductStatus | 'all' | undefined) ?? 'all'
}
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">{{ t('admin.catalogue') }}</p>
        <h2 class="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          {{ t('admin.products') }}
        </h2>
        <p class="mt-1.5 text-xs text-ink-muted">
          {{ t('admin.productsIntro', { count: data?.total ?? 0 }) }}
        </p>
      </div>
      <Button size="sm" @click="openCreate">
        <Plus class="size-4" aria-hidden="true" />
        {{ t('admin.newProduct') }}
      </Button>
    </div>

    <div class="flex flex-col gap-3 rounded-2xl border border-line bg-cream p-3 sm:flex-row">
      <div class="relative flex-1">
        <Search
          class="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
          aria-hidden="true"
        />
        <Input v-model="searchInput" :placeholder="t('admin.searchProducts')" class="h-10 pl-9" />
      </div>
      <Select
        :model-value="statusFilter"
        :options="statusOptions"
        class="h-10 sm:w-44"
        @update:model-value="setStatusFilter"
      />
    </div>

    <div class="overflow-hidden rounded-2xl border border-line bg-cream">
      <div class="overflow-x-auto">
        <table class="w-full min-w-[820px] text-left text-xs">
          <thead class="bg-paper/60 text-[9px] tracking-[0.1em] text-ink-muted uppercase">
            <tr>
              <th class="px-5 py-3 font-semibold">{{ t('admin.product') }}</th>
              <th class="px-3 py-3 font-semibold">{{ t('admin.category') }}</th>
              <th class="px-3 py-3 font-semibold">{{ t('admin.price') }}</th>
              <th class="px-3 py-3 font-semibold">{{ t('admin.status') }}</th>
              <th class="px-3 py-3 text-right font-semibold">{{ t('admin.soldLabel') }}</th>
              <th class="px-5 py-3 text-right font-semibold">{{ t('admin.actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <template v-if="isPending">
              <tr v-for="index in 6" :key="index" class="border-t border-line/70">
                <td colspan="6" class="px-5 py-3"><Skeleton class="h-12 rounded-lg" /></td>
              </tr>
            </template>
            <template v-else>
              <tr
                v-for="product in data?.items ?? []"
                :key="product.id"
                class="border-t border-line/70"
              >
                <td class="px-5 py-3.5">
                  <div class="flex items-center gap-3">
                    <img
                      :src="product.images[0]"
                      :alt="product.name"
                      class="size-11 rounded-lg border border-line bg-[#efe9df] object-cover"
                    />
                    <div class="min-w-0">
                      <p class="truncate font-semibold text-ink">
                        {{ product.name }}
                      </p>
                      <p class="truncate text-[10px] text-ink-muted">/{{ product.slug }}</p>
                    </div>
                  </div>
                </td>
                <td class="px-3 py-3.5 text-ink-soft">{{ categoryName(product.categoryId) }}</td>
                <td class="px-3 py-3.5 font-semibold text-ink">
                  {{ formatMoney(product.basePrice, Currency.USD) }}
                </td>
                <td class="px-3 py-3.5">
                  <button type="button" @click="toggleMutation.mutate(product)">
                    <Badge
                      :tone="
                        product.status === ProductStatus.Active
                          ? 'success'
                          : product.status === ProductStatus.Draft
                            ? 'warning'
                            : 'neutral'
                      "
                    >
                      {{ product.status }}
                    </Badge>
                  </button>
                </td>
                <td class="px-3 py-3.5 text-right text-ink-soft">{{ product.soldCount }}</td>
                <td class="px-5 py-3.5">
                  <div class="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      class="grid size-7 place-items-center rounded-lg text-ink-muted hover:bg-ink/5 hover:text-ink"
                      :aria-label="t('admin.editProduct')"
                      @click="openEdit(product)"
                    >
                      <Pencil class="size-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      class="grid size-7 place-items-center rounded-lg text-ink-muted hover:bg-ink/5 hover:text-ink"
                      :aria-label="t('admin.duplicateProduct')"
                      @click="duplicateMutation.mutate(product.id)"
                    >
                      <Copy class="size-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      class="grid size-7 place-items-center rounded-lg text-ink-muted hover:bg-red-50 hover:text-red-600"
                      :aria-label="t('admin.deleteProduct')"
                      @click="askDelete(product)"
                    >
                      <Trash2 class="size-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>

      <EmptyState
        v-if="!isPending && !data?.items.length"
        :title="t('admin.noProducts')"
        :description="t('admin.noProductsBody')"
      >
        <template #action>
          <Button size="sm" @click="openCreate">{{ t('admin.createProduct') }}</Button>
        </template>
      </EmptyState>
    </div>

    <!-- 编辑器 -->
    <Modal
      v-model:open="formOpen"
      :title="editingId ? t('admin.editProductTitle') : t('admin.newProductTitle')"
      :description="t('admin.productFormNote')"
      class="max-w-2xl"
    >
      <form class="space-y-4" @submit.prevent="saveMutation.mutate()">
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5 sm:col-span-2">
            <Label for="product-name" required>{{ t('admin.name') }}</Label>
            <Input id="product-name" v-model="form.name" placeholder="Classic Cotton Tee" />
          </div>
          <div class="space-y-1.5">
            <Label for="product-slug">{{ t('admin.slug') }}</Label>
            <Input id="product-slug" v-model="form.slug" placeholder="classic-cotton-tee" />
          </div>
          <div class="space-y-1.5">
            <Label for="product-category" required>{{ t('admin.category') }}</Label>
            <Select id="product-category" v-model="form.categoryId" :options="categoryOptions" />
          </div>
          <div class="space-y-1.5">
            <Label for="product-price" required>{{ t('admin.basePrice') }}</Label>
            <Input
              id="product-price"
              v-model="form.price"
              inputmode="decimal"
              placeholder="29.00"
            />
          </div>
          <div class="space-y-1.5">
            <Label for="product-status">{{ t('admin.status') }}</Label>
            <Select id="product-status" v-model="form.status" :options="formStatusOptions" />
          </div>
          <div class="space-y-1.5 sm:col-span-2">
            <Label for="product-tagline">{{ t('admin.tagline') }}</Label>
            <Input
              id="product-tagline"
              v-model="form.tagline"
              placeholder="The one you reach for every week."
            />
          </div>
          <div class="space-y-1.5 sm:col-span-2">
            <Label for="product-description">{{ t('admin.description') }}</Label>
            <Textarea id="product-description" v-model="form.description" :rows="3" />
          </div>
          <div class="space-y-1.5 sm:col-span-2">
            <Label for="product-image">{{ t('admin.imageUrl') }}</Label>
            <Input
              id="product-image"
              v-model="form.image"
              :placeholder="'/products/tee-classic-front.png'"
            />
          </div>
          <div
            class="flex items-center justify-between rounded-xl border border-line bg-paper px-4 py-3 sm:col-span-2"
          >
            <div>
              <p class="text-xs font-semibold text-ink">{{ t('admin.featured') }}</p>
              <p class="text-[10px] text-ink-muted">{{ t('admin.featuredHint') }}</p>
            </div>
            <Switch v-model="form.featured" />
          </div>
        </div>

        <div class="flex justify-end gap-2 border-t border-line pt-4">
          <Button variant="ghost" type="button" @click="formOpen = false">{{
            t('admin.cancel')
          }}</Button>
          <Button type="submit" :loading="saveMutation.isPending.value">
            {{ editingId ? t('admin.saveChanges') : t('admin.createProduct') }}
          </Button>
        </div>
      </form>
    </Modal>

    <!-- 删除确认 -->
    <Modal
      v-model:open="deleteOpen"
      :title="t('admin.deleteTitle')"
      :description="t('admin.deleteBody', { name: deleteTarget?.name ?? '' })"
    >
      <div class="flex justify-end gap-2">
        <Button variant="ghost" @click="deleteOpen = false">{{ t('admin.cancel') }}</Button>
        <Button
          class="!bg-red-600 hover:!bg-red-700"
          :loading="deleteMutation.isPending.value"
          @click="deleteTarget && deleteMutation.mutate(deleteTarget.id)"
        >
          {{ t('common.delete') }}
        </Button>
      </div>
    </Modal>
  </div>
</template>
