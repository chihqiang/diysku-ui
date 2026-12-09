/** 商品搜索对话框组件。 */
<script setup lang="ts">
import { ArrowRight, Search, X } from 'lucide-vue-next'
import { useDebounce } from '@vueuse/core'
import { useQuery } from '@tanstack/vue-query'
import { storeToRefs } from 'pinia'
import { nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'

import Badge from '@/components/ui/Badge.vue'
import Modal from '@/components/ui/Modal.vue'
import Price from '@/components/ui/Price.vue'
import Spinner from '@/components/ui/Spinner.vue'
import { listProducts } from '@/services/catalog.service'
import { useUiStore } from '@/stores/ui'

const ui = useUiStore()
const { searchOpen } = storeToRefs(ui)
const router = useRouter()
const { t } = useI18n()
const term = ref('')
const input = ref<HTMLInputElement | null>(null)
const debounced = useDebounce(term, 220)

const { data, isFetching } = useQuery({
  queryKey: ['product-search', debounced],
  queryFn: () => listProducts({ search: debounced.value, pageSize: 6 }),
  enabled: () => debounced.value.trim().length > 1,
})

/**
 * 搜索弹窗打开时聚焦输入框，关闭时清空关键词。
 */
watch(searchOpen, async (open) => {
  if (open) {
    await nextTick()
    input.value?.focus()
  } else {
    term.value = ''
  }
})

/**
 * 跳转至商品详情页面。
 */
function goToProduct(slug: string): void {
  ui.closeSearch()
  void router.push(`/products/${slug}`)
}

/**
 * 查看全部结果。
 */
function viewAll(): void {
  ui.closeSearch()
  void router.push({ name: 'products', query: { q: term.value } })
}
</script>

<template>
  <Modal
    v-model:open="searchOpen"
    :title="t('search.title')"
    :description="t('search.description')"
    class="max-w-2xl"
  >
    <div class="relative">
      <Search
        class="absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-muted"
        aria-hidden="true"
      />
      <input
        ref="input"
        v-model="term"
        type="text"
        :placeholder="t('search.placeholder')"
        class="h-12 w-full rounded-2xl border border-line bg-paper pr-10 pl-11 text-sm text-ink placeholder:text-ink-muted focus:border-ink/40 focus:outline-none"
      />
      <button
        v-if="term"
        type="button"
        class="absolute top-1/2 right-3 grid size-7 -translate-y-1/2 place-items-center rounded-full text-ink-muted hover:bg-ink/5"
        :aria-label="t('search.clear')"
        @click="term = ''"
      >
        <X class="size-4" aria-hidden="true" />
      </button>
    </div>

    <div class="mt-5 min-h-28">
      <div v-if="isFetching" class="flex justify-center py-10">
        <Spinner />
      </div>

      <div v-else-if="term.trim().length < 2" class="grid gap-2 py-4">
        <p class="eyebrow">{{ t('search.popular') }}</p>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="tag in ['T-shirt', 'Hoodie', 'Tote', 'Mug', 'Gift']"
            :key="tag"
            type="button"
            class="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-ink-soft transition-colors hover:border-ink/30 hover:text-ink"
            @click="term = tag"
          >
            {{ tag }}
          </button>
        </div>
      </div>

      <div v-else-if="data?.items.length" class="divide-y divide-line">
        <button
          v-for="product in data.items"
          :key="product.id"
          type="button"
          class="flex w-full items-center gap-4 py-3 text-left transition-opacity hover:opacity-70"
          @click="goToProduct(product.slug)"
        >
          <img
            :src="product.images[0]"
            :alt="product.name"
            class="size-14 rounded-xl border border-line bg-[#efe9df] object-cover"
          />
          <span class="min-w-0 flex-1">
            <span class="block truncate text-sm font-semibold text-ink">{{ product.name }}</span>
            <span class="block truncate text-xs text-ink-muted">{{ product.tagline }}</span>
          </span>
          <Price :amount="product.basePrice" size="sm" />
        </button>
        <button
          type="button"
          class="flex w-full items-center justify-between py-4 text-xs font-bold tracking-[0.14em] text-ink uppercase"
          @click="viewAll"
        >
          {{ t('search.seeAll') }}
          <ArrowRight class="size-4" aria-hidden="true" />
        </button>
      </div>

      <div v-else class="py-10 text-center">
        <Badge tone="outline">{{ t('search.noMatches') }}</Badge>
        <p class="mt-3 text-sm text-ink-muted">
          {{ t('search.noMatchesBody', { term }) }}
        </p>
      </div>
    </div>
  </Modal>
</template>
