<script setup lang="ts">
import { ClipboardList, Download, Send } from 'lucide-vue-next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { computed, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import Badge from '@/components/ui/Badge.vue'
import Input from '@/components/ui/Input.vue'
import Modal from '@/components/ui/Modal.vue'
import Select from '@/components/ui/Select.vue'
import Skeleton from '@/components/ui/Skeleton.vue'
import Textarea from '@/components/ui/Textarea.vue'
import { Button } from '@/components/ui/button'
import { useLabels } from '@/composables/useLabels'
import {
  getOutlineRequestFiles,
  listOutlineRequests,
  quoteOutlineRequest,
  updateOutlineRequestStatus,
} from '@/services/outline-request.service'
import { Currency, OutlineDifficulty, OutlineRequestStatus, type OutlineRequest } from '@/types'
import { formatDate } from '@/utils/date'
import { downloadOutlineFile } from '@/utils/image-outline'
import { formatMoney } from '@/utils/money'

const { t } = useI18n()
const labels = useLabels()
const queryClient = useQueryClient()
const statusFilter = ref<'all' | OutlineRequestStatus>('all')
const selected = ref<OutlineRequest | null>(null)
const quoteOpen = ref(false)
const filesOpen = ref(false)

const { data: requests, isPending } = useQuery({
  queryKey: computed(() => ['admin-outline-requests', statusFilter.value]),
  queryFn: () => listOutlineRequests({ status: statusFilter.value }),
})

const { data: files } = useQuery({
  queryKey: computed(() => ['admin-outline-request-files', selected.value?.id]),
  queryFn: () => getOutlineRequestFiles(selected.value?.id ?? ''),
  enabled: computed(() => Boolean(selected.value && filesOpen.value)),
})

const quoteForm = reactive({
  amount: '',
  leadTime: '5',
  difficulty: OutlineDifficulty.Medium,
  note: '',
})

const difficultyOptions = computed(() =>
  Object.values(OutlineDifficulty).map((value) => ({
    value,
    label: labels.outlineDifficulty(value),
  })),
)

const statusOptions = computed(() => [
  { value: 'all', label: t('outlineRequests.all') },
  ...Object.values(OutlineRequestStatus).map((value) => ({
    value,
    label: labels.outlineStatus(value),
  })),
])

const quoteMutation = useMutation({
  mutationFn: () =>
    quoteOutlineRequest(selected.value!.id, {
      amount: Math.round(Number(quoteForm.amount) * 100),
      leadTimeDays: Number(quoteForm.leadTime),
      difficulty: quoteForm.difficulty,
      note: quoteForm.note,
    }),
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin-outline-requests'] })
    quoteOpen.value = false
    toast.success(t('outlineRequests.quoteSent'))
  },
  onError: () => toast.error(t('outlineRequests.quoteError')),
})

const statusMutation = useMutation({
  mutationFn: ({ request, status }: { request: OutlineRequest; status: OutlineRequestStatus }) =>
    updateOutlineRequestStatus(request.id, status),
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin-outline-requests'] })
  },
})

function openQuote(request: OutlineRequest): void {
  selected.value = request
  quoteForm.amount = request.quoteAmount ? (request.quoteAmount / 100).toFixed(2) : ''
  quoteForm.leadTime = String(request.leadTimeDays ?? 5)
  quoteForm.difficulty = request.difficulty ?? OutlineDifficulty.Medium
  quoteForm.note = request.technicianNote ?? ''
  quoteOpen.value = true
}

function openFiles(request: OutlineRequest): void {
  selected.value = request
  filesOpen.value = true
}

function downloadFile(
  kind: 'svg' | 'svgReal' | 'flippedSvg' | 'maskUrl' | 'innerUrl' | 'finalUrl',
): void {
  if (!files.value) return
  const value = files.value[kind]
  if (!value) return
  const extension = kind === 'svg' || kind === 'svgReal' || kind === 'flippedSvg' ? 'svg' : 'png'
  downloadOutlineFile(value, `${selected.value?.number ?? 'outline'}-${kind}.${extension}`)
}
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">{{ t('admin.outlineRequests') }}</p>
        <h1 class="mt-2 font-display text-3xl font-semibold tracking-tight">
          {{ t('outlineRequests.title') }}
        </h1>
        <p class="mt-2 max-w-2xl text-sm text-ink-muted">{{ t('outlineRequests.adminIntro') }}</p>
      </div>
      <div class="w-48">
        <Select v-model="statusFilter" :options="statusOptions" />
      </div>
    </div>

    <div v-if="isPending" class="grid gap-3">
      <Skeleton v-for="index in 3" :key="index" class="h-40 rounded-3xl" />
    </div>

    <div v-else-if="requests?.length" class="grid gap-3">
      <article
        v-for="request in requests"
        :key="request.id"
        class="rounded-3xl border border-line bg-cream p-4"
      >
        <div class="flex flex-wrap gap-4">
          <div class="size-24 shrink-0 overflow-hidden rounded-2xl border border-line bg-[#efe9df]">
            <img :src="request.previewUrl" :alt="request.number" class="size-full object-contain" />
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <p class="text-sm font-semibold text-ink">{{ request.number }}</p>
              <Badge tone="outline">{{ labels.outlineStatus(request.status) }}</Badge>
            </div>
            <p class="mt-1 text-[11px] text-ink-muted">
              {{ request.contactName }} · {{ request.contactEmail }}
            </p>
            <p class="mt-1 text-[11px] text-ink-muted">
              {{ request.sourceName }} · {{ formatDate(request.createdAt) }}
            </p>
            <p v-if="request.notes" class="mt-1 line-clamp-2 text-[11px] text-ink-muted">
              {{ request.notes }}
            </p>
            <p v-if="request.quoteAmount !== undefined" class="mt-2 text-sm font-semibold text-ink">
              {{ formatMoney(request.quoteAmount, Currency.USD) }}
              <span class="ml-1 text-[10px] font-normal text-ink-muted">{{
                t('outlineRequests.leadDays', { count: request.leadTimeDays ?? 0 })
              }}</span>
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2 self-start">
            <Button variant="outline" size="sm" @click="openFiles(request)">
              <Download class="size-3.5" aria-hidden="true" />
              {{ t('outlineRequests.files') }}
            </Button>
            <Button
              v-if="
                request.status === OutlineRequestStatus.Submitted ||
                request.status === OutlineRequestStatus.Reviewing
              "
              size="sm"
              @click="openQuote(request)"
            >
              <Send class="size-3.5" aria-hidden="true" />
              {{ t('outlineRequests.review') }}
            </Button>
            <Button
              v-if="request.status === OutlineRequestStatus.Quoted"
              variant="outline"
              size="sm"
              @click="openQuote(request)"
            >
              {{ t('outlineRequests.sendQuote') }}
            </Button>
            <Button
              v-if="request.status === OutlineRequestStatus.Paid"
              variant="primary"
              size="sm"
              @click="statusMutation.mutate({ request, status: OutlineRequestStatus.InProduction })"
            >
              {{ t('outlineRequests.markProduction') }}
            </Button>
            <Button
              v-if="request.status === OutlineRequestStatus.InProduction"
              variant="primary"
              size="sm"
              @click="statusMutation.mutate({ request, status: OutlineRequestStatus.Completed })"
            >
              {{ t('outlineRequests.markCompleted') }}
            </Button>
          </div>
        </div>
      </article>
    </div>

    <div v-else class="rounded-3xl border border-line bg-cream p-10 text-center">
      <ClipboardList class="mx-auto size-8 text-ink-muted" aria-hidden="true" />
      <p class="mt-3 text-sm font-semibold text-ink">{{ t('outlineRequests.emptyTitle') }}</p>
    </div>

    <Modal
      v-model:open="quoteOpen"
      :title="t('outlineRequests.review')"
      :description="selected?.number"
    >
      <div class="space-y-3">
        <div>
          <label
            class="mb-1.5 block text-[10px] font-bold tracking-[0.1em] text-ink-muted uppercase"
            >{{ t('outlineRequests.quoteAmount') }}</label
          >
          <Input
            v-model="quoteForm.amount"
            type="number"
            min="0"
            step="0.01"
            :placeholder="t('outlineRequests.amountHint')"
          />
        </div>
        <div>
          <label
            class="mb-1.5 block text-[10px] font-bold tracking-[0.1em] text-ink-muted uppercase"
            >{{ t('outlineRequests.leadTime') }}</label
          >
          <Input
            v-model="quoteForm.leadTime"
            type="number"
            min="1"
            :placeholder="t('outlineRequests.leadHint')"
          />
        </div>
        <div>
          <label
            class="mb-1.5 block text-[10px] font-bold tracking-[0.1em] text-ink-muted uppercase"
            >{{ t('outlineRequests.difficulty') }}</label
          >
          <Select v-model="quoteForm.difficulty" :options="difficultyOptions" />
        </div>
        <div>
          <label
            class="mb-1.5 block text-[10px] font-bold tracking-[0.1em] text-ink-muted uppercase"
            >{{ t('outlineRequests.technicianNote') }}</label
          >
          <Textarea v-model="quoteForm.note" :rows="3" />
        </div>
        <div class="flex justify-end gap-2 border-t border-line pt-3">
          <Button variant="ghost" @click="quoteOpen = false">{{ t('common.cancel') }}</Button>
          <Button
            variant="primary"
            :loading="quoteMutation.isPending.value"
            :disabled="!quoteForm.amount"
            @click="quoteMutation.mutate()"
          >
            {{ t('outlineRequests.sendQuote') }}
          </Button>
        </div>
      </div>
    </Modal>

    <Modal
      v-model:open="filesOpen"
      :title="t('outlineRequests.files')"
      :description="selected?.number"
    >
      <div v-if="files" class="grid grid-cols-2 gap-2">
        <Button variant="outline" @click="downloadFile('svg')">SVG</Button>
        <Button variant="outline" @click="downloadFile('svgReal')">SVG + image</Button>
        <Button variant="outline" @click="downloadFile('maskUrl')">Mask</Button>
        <Button variant="outline" @click="downloadFile('innerUrl')">Inner</Button>
        <Button variant="outline" @click="downloadFile('finalUrl')">Final</Button>
        <Button variant="outline" @click="downloadFile('flippedSvg')">Flipped</Button>
      </div>
      <p v-else class="text-sm text-ink-muted">{{ t('common.loading') }}</p>
    </Modal>
  </div>
</template>
