/** 后台素材库管理页面。 */
<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { Search, Star, Trash2 } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import Badge from '@/components/ui/Badge.vue'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/ui/EmptyState.vue'
import Modal from '@/components/ui/Modal.vue'
import Skeleton from '@/components/ui/Skeleton.vue'
import ClipartGlyph from '@/components/studio/ClipartGlyph.vue'
import TemplatePreview from '@/components/studio/TemplatePreview.vue'
import {
  deleteClipart,
  deleteTemplate,
  listCategories,
  listCliparts,
  listTemplates,
  updateClipart,
  updateTemplate,
} from '@/services/catalog.service'
import { CategoryType } from '@/types'
import type { Clipart, DesignTemplate } from '@/types'
import { cn } from '@/utils/cn'
import { useLabels } from '@/composables/useLabels'

type LibraryTab = 'templates' | 'cliparts'
type DeleteTarget = { type: 'template'; item: DesignTemplate } | { type: 'clipart'; item: Clipart }

const queryClient = useQueryClient()
const { t } = useI18n()
const labels = useLabels()
const tab = ref<LibraryTab>('templates')
const search = ref('')
const deleteTarget = ref<DeleteTarget | null>(null)
const deleteOpen = ref(false)

const { data: templates, isPending: templatesPending } = useQuery({
  queryKey: ['admin-templates'],
  queryFn: () => listTemplates(),
})

const { data: cliparts, isPending: clipartsPending } = useQuery({
  queryKey: ['admin-cliparts'],
  queryFn: () => listCliparts(),
})

const { data: categories } = useQuery({
  queryKey: ['admin-library-categories'],
  queryFn: () => listCategories(CategoryType.Clipart),
})

/** 按关键词与分类过滤后的模板列表。 */
const filteredTemplates = computed(() => {
  const term = search.value.trim().toLowerCase()
  return (templates.value ?? []).filter((template) =>
    term ? `${template.name} ${template.tags.join(' ')}`.toLowerCase().includes(term) : true,
  )
})

/** 按关键词与分类过滤后的剪贴画列表。 */
const filteredCliparts = computed(() => {
  const term = search.value.trim().toLowerCase()
  return (cliparts.value ?? []).filter((clipart) =>
    term ? `${clipart.name} ${clipart.tags.join(' ')}`.toLowerCase().includes(term) : true,
  )
})

/**
 * 取分类的本地化名称。
 */
const categoryName = (id: string) => {
  const category = categories.value?.find((item) => item.id === id)
  return category ? labels.categoryName(category) : '—'
}

const toggleTemplate = useMutation({
  mutationFn: (template: DesignTemplate) =>
    updateTemplate(template.id, { featured: !template.featured }),
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin-templates'] })
    toast.success(t('admin.templateUpdated'))
  },
})

const toggleClipart = useMutation({
  mutationFn: (clipart: Clipart) => updateClipart(clipart.id, { featured: !clipart.featured }),
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin-cliparts'] })
    toast.success(t('admin.clipartUpdated'))
  },
})

const removeMutation = useMutation({
  mutationFn: async (target: DeleteTarget) => {
    if (target.type === 'template') await deleteTemplate(target.item.id)
    else await deleteClipart(target.item.id)
  },
  onSuccess: async () => {
    deleteOpen.value = false
    deleteTarget.value = null
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-templates'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-cliparts'] }),
      queryClient.invalidateQueries({ queryKey: ['studio-templates'] }),
      queryClient.invalidateQueries({ queryKey: ['studio-cliparts'] }),
    ])
    toast.success(t('admin.removed'))
  },
})

/**
 * 打开删除确认对话框。
 */
function askDelete(target: DeleteTarget): void {
  deleteTarget.value = target
  deleteOpen.value = true
}

/**
 * 切换素材库的标签页。
 */
function switchTab(value: LibraryTab): void {
  tab.value = value
  search.value = ''
}
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">{{ t('admin.creativeAssets') }}</p>
        <h2 class="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          {{ t('admin.designLibrary') }}
        </h2>
        <p class="mt-1.5 text-xs text-ink-muted">
          {{ t('admin.libraryIntro') }}
        </p>
      </div>
      <div class="flex items-center gap-2">
        <Badge tone="outline">{{ t('admin.templates', { count: templates?.length ?? 0 }) }}</Badge>
        <Badge tone="outline">{{ t('admin.cliparts', { count: cliparts?.length ?? 0 }) }}</Badge>
      </div>
    </div>

    <div
      class="flex flex-col gap-3 rounded-2xl border border-line bg-cream p-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <div class="flex gap-1">
        <button
          v-for="item in [
            { value: 'templates' as const, label: t('studio.templates') },
            { value: 'cliparts' as const, label: t('studio.cliparts') },
          ]"
          :key="item.value"
          type="button"
          :class="
            cn(
              'rounded-full px-4 py-2 text-xs font-semibold transition-colors',
              tab === item.value ? 'bg-ink text-paper' : 'text-ink-soft hover:bg-ink/5',
            )
          "
          @click="switchTab(item.value)"
        >
          {{ item.label }}
        </button>
      </div>
      <div class="relative sm:w-64">
        <Search
          class="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
          aria-hidden="true"
        />
        <input
          v-model="search"
          type="search"
          :placeholder="
            t('admin.searchLibrary', {
              tab: tab === 'templates' ? t('studio.templates') : t('studio.cliparts'),
            })
          "
          class="h-9 w-full rounded-full border border-line bg-paper pr-3 pl-9 text-xs text-ink placeholder:text-ink-muted focus:border-ink/40 focus:outline-none"
        />
      </div>
    </div>

    <div v-if="tab === 'templates'">
      <div v-if="templatesPending" class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Skeleton v-for="index in 8" :key="index" class="aspect-[4/5] rounded-2xl" />
      </div>
      <div v-else-if="filteredTemplates.length" class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article
          v-for="template in filteredTemplates"
          :key="template.id"
          class="overflow-hidden rounded-2xl border border-line bg-cream"
        >
          <TemplatePreview
            :template="template"
            :cliparts="cliparts ?? []"
            class="aspect-square w-full"
          />
          <div class="p-3.5">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <p class="truncate text-sm font-semibold text-ink">
                  {{ template.name }}
                </p>
                <p class="truncate text-[10px] text-ink-muted">
                  {{ categoryName(template.categoryId) }}
                </p>
              </div>
              <span class="shrink-0 text-[10px] font-semibold text-ink-muted">{{
                template.tags[0] ?? ''
              }}</span>
            </div>
            <div class="mt-3 flex items-center justify-between">
              <Badge :tone="template.featured ? 'lime' : 'outline'">
                {{ template.featured ? t('admin.featuredLabel') : t('admin.standard') }}
              </Badge>
              <div class="flex items-center gap-1">
                <button
                  type="button"
                  class="grid size-7 place-items-center rounded-lg text-ink-muted hover:bg-ink/5 hover:text-ink"
                  :aria-label="t('admin.feature', { type: t('studio.templates') })"
                  @click="toggleTemplate.mutate(template)"
                >
                  <Star
                    class="size-3.5"
                    :class="{ 'fill-brand-500 text-brand-500': template.featured }"
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  class="grid size-7 place-items-center rounded-lg text-ink-muted hover:bg-red-50 hover:text-red-600"
                  :aria-label="t('admin.deleteTemplate')"
                  @click="askDelete({ type: 'template', item: template })"
                >
                  <Trash2 class="size-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </article>
      </div>
      <EmptyState
        v-else
        :title="t('admin.noTemplates')"
        :description="t('admin.noTemplatesBody')"
      />
    </div>

    <div v-else>
      <div v-if="clipartsPending" class="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <Skeleton v-for="index in 12" :key="index" class="aspect-square rounded-2xl" />
      </div>
      <div v-else-if="filteredCliparts.length" class="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <article
          v-for="clipart in filteredCliparts"
          :key="clipart.id"
          class="rounded-2xl border border-line bg-cream p-3"
        >
          <div class="grid aspect-square place-items-center rounded-xl bg-paper">
            <ClipartGlyph :clipart="clipart" class="size-12 text-ink" />
          </div>
          <p class="mt-2 truncate text-[11px] font-semibold text-ink">
            {{ clipart.name }}
          </p>
          <p class="truncate text-[9px] text-ink-muted">{{ categoryName(clipart.categoryId) }}</p>
          <div class="mt-2 flex items-center justify-between">
            <Badge :tone="clipart.featured ? 'lime' : 'outline'">{{
              t('admin.uses', { count: clipart.useCount })
            }}</Badge>
            <div class="flex items-center gap-1">
              <button
                type="button"
                class="grid size-6 place-items-center rounded text-ink-muted hover:bg-ink/5 hover:text-ink"
                :aria-label="t('admin.feature', { type: t('studio.cliparts') })"
                @click="toggleClipart.mutate(clipart)"
              >
                <Star
                  class="size-3"
                  :class="{ 'fill-brand-500 text-brand-500': clipart.featured }"
                  aria-hidden="true"
                />
              </button>
              <button
                type="button"
                class="grid size-6 place-items-center rounded text-ink-muted hover:bg-red-50 hover:text-red-600"
                :aria-label="t('admin.deleteClipart')"
                @click="askDelete({ type: 'clipart', item: clipart })"
              >
                <Trash2 class="size-3" aria-hidden="true" />
              </button>
            </div>
          </div>
        </article>
      </div>
      <EmptyState v-else :title="t('admin.noCliparts')" :description="t('admin.noTemplatesBody')" />
    </div>

    <Modal
      v-model:open="deleteOpen"
      :title="t('admin.removeTitle')"
      :description="t('admin.removeBody', { name: deleteTarget?.item.name ?? '' })"
    >
      <div class="flex justify-end gap-2">
        <Button variant="ghost" @click="deleteOpen = false">{{ t('admin.cancel') }}</Button>
        <Button
          class="!bg-red-600 hover:!bg-red-700"
          :loading="removeMutation.isPending.value"
          @click="deleteTarget && removeMutation.mutate(deleteTarget)"
        >
          {{ t('common.remove') }}
        </Button>
      </div>
    </Modal>
  </div>
</template>
