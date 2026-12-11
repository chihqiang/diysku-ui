<script setup lang="ts">
import { ArrowLeft, Check, CreditCard } from 'lucide-vue-next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import Badge from '@/components/ui/Badge.vue'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/ui/EmptyState.vue'
import Skeleton from '@/components/ui/Skeleton.vue'
import { useLabels } from '@/composables/useLabels'
import {
  acceptOutlineQuote,
  getOutlineRequest,
  getOutlineRequestFiles,
  payOutlineRequest,
} from '@/services/outline-request.service'
import { OutlineRequestStatus, Currency, type OutlineRequest } from '@/types'
import { formatDate } from '@/utils/date'
import { formatMoney } from '@/utils/money'
import { downloadOutlineFile } from '@/utils/image-outline'

const route = useRoute()
const { t } = useI18n()
const labels = useLabels()
const queryClient = useQueryClient()
const id = String(route.params.id ?? '')

const { data: request, isPending } = useQuery<OutlineRequest | undefined>({
  queryKey: ['account-outline-request', id],
  queryFn: () => getOutlineRequest(id),
  enabled: Boolean(id),
})

const { data: files } = useQuery({
  queryKey: ['account-outline-request-files', id],
  queryFn: () => getOutlineRequestFiles(id),
  enabled: Boolean(id),
})

const acceptMutation = useMutation({
  mutationFn: () => acceptOutlineQuote(id),
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ['account-outline-request', id] })
    toast.success(t('outlineRequests.accepted'))
  },
})

const payMutation = useMutation({
  mutationFn: () => payOutlineRequest(id),
  onSuccess: async (updated) => {
    await queryClient.invalidateQueries({ queryKey: ['account-outline-request', id] })
    toast.success(t('outlineRequests.paid', { number: updated.orderNumber ?? '' }))
  },
})

function download(
  key: 'svg' | 'svgReal' | 'flippedSvg' | 'maskUrl' | 'innerUrl' | 'finalUrl',
): void {
  if (!files.value) return
  const value = files.value[key]
  if (!value) return
  const extension = key === 'svg' || key === 'svgReal' || key === 'flippedSvg' ? 'svg' : 'png'
  downloadOutlineFile(value, `${request.value?.number ?? 'outline'}-${key}.${extension}`)
}
</script>

<template>
  <div>
    <RouterLink
      to="/account/outline-requests"
      class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted hover:text-ink"
    >
      <ArrowLeft class="size-3.5" aria-hidden="true" />
      {{ t('outlineRequests.back') }}
    </RouterLink>

    <div v-if="isPending" class="mt-6 space-y-4">
      <Skeleton class="h-12 w-64 rounded-2xl" />
      <Skeleton class="h-80 rounded-3xl" />
    </div>

    <EmptyState
      v-else-if="!request"
      class="mt-7 rounded-3xl border border-line bg-cream"
      :title="t('outlineRequests.notFound')"
      description=""
    />

    <div v-else class="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <div class="space-y-4">
        <div class="rounded-3xl border border-line bg-cream p-5">
          <div class="flex flex-wrap items-center gap-2">
            <p class="text-[10px] font-bold tracking-[0.15em] text-ink-muted uppercase">
              {{ request.number }}
            </p>
            <Badge tone="outline">{{ labels.outlineStatus(request.status) }}</Badge>
          </div>
          <h1 class="mt-2 font-display text-3xl font-semibold text-ink">
            {{ request.sourceName }}
          </h1>
          <p class="mt-1 text-[11px] text-ink-muted">
            {{ t('outlineRequests.submitted', { date: formatDate(request.createdAt) }) }}
          </p>
        </div>

        <div
          class="flex min-h-[360px] items-center justify-center rounded-3xl border border-line bg-[#efe9df] p-6"
        >
          <img
            :src="request.previewUrl"
            :alt="request.sourceName"
            class="max-h-[420px] max-w-full object-contain shadow-lg"
          />
        </div>

        <div v-if="files" class="rounded-3xl border border-line bg-paper p-5">
          <p class="text-[11px] font-bold tracking-[0.1em] text-ink uppercase">
            {{ t('outlineRequests.downloadFiles') }}
          </p>
          <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Button variant="outline" size="sm" @click="download('svg')">SVG</Button>
            <Button variant="outline" size="sm" @click="download('svgReal')">SVG + image</Button>
            <Button variant="outline" size="sm" @click="download('maskUrl')">Mask</Button>
            <Button variant="outline" size="sm" @click="download('innerUrl')">Inner</Button>
            <Button variant="outline" size="sm" @click="download('finalUrl')">Final</Button>
            <Button variant="outline" size="sm" @click="download('flippedSvg')">Flipped</Button>
          </div>
        </div>
      </div>

      <aside class="space-y-4">
        <div class="rounded-3xl border border-line bg-paper p-5">
          <p class="text-[11px] font-bold tracking-[0.1em] text-ink uppercase">
            {{ t('outlineRequests.quote') }}
          </p>
          <p
            v-if="request.quoteAmount === undefined"
            class="mt-3 text-[11px] leading-relaxed text-ink-muted"
          >
            {{ t('outlineRequests.quotePending') }}
          </p>
          <template v-else>
            <p class="mt-3 font-display text-3xl font-semibold text-ink">
              {{ formatMoney(request.quoteAmount, Currency.USD) }}
            </p>
            <div class="mt-3 space-y-1 text-[11px] text-ink-muted">
              <p>
                {{ t('outlineRequests.leadTime') }}:
                {{ t('outlineRequests.leadDays', { count: request.leadTimeDays ?? 0 }) }}
              </p>
              <p v-if="request.difficulty">
                {{ t('outlineRequests.difficulty') }}:
                {{ labels.outlineDifficulty(request.difficulty) }}
              </p>
              <p v-if="request.technicianNote" class="rounded-lg bg-lime/30 p-2 text-ink/70">
                {{ request.technicianNote }}
              </p>
            </div>
          </template>
        </div>

        <div
          v-if="request.status === OutlineRequestStatus.Quoted"
          class="rounded-3xl border border-line bg-paper p-5"
        >
          <p class="text-[11px] leading-relaxed text-ink-muted">
            {{ t('outlineRequests.quoteReady') }}
          </p>
          <Button class="mt-3 w-full" @click="acceptMutation.mutate()">
            <Check class="size-4" aria-hidden="true" />
            {{ t('outlineRequests.accept') }}
          </Button>
        </div>

        <div
          v-if="request.status === OutlineRequestStatus.Accepted"
          class="rounded-3xl border border-line bg-paper p-5"
        >
          <p class="text-[11px] leading-relaxed text-ink-muted">
            {{ t('outlineRequests.accepted') }}
          </p>
          <Button class="mt-3 w-full" variant="primary" @click="payMutation.mutate()">
            <CreditCard class="size-4" aria-hidden="true" />
            {{ t('outlineRequests.pay') }}
          </Button>
        </div>

        <div v-if="request.orderNumber" class="rounded-3xl border border-lime bg-lime/30 p-5">
          <p class="text-[10px] font-bold tracking-[0.1em] text-ink-muted uppercase">
            {{ t('outlineRequests.orderNumber') }}
          </p>
          <p class="mt-1 font-display text-2xl font-semibold text-ink">{{ request.orderNumber }}</p>
        </div>

        <div class="rounded-3xl border border-line bg-paper p-5 text-[11px] text-ink-muted">
          <p class="font-semibold text-ink">{{ t('outlineRequests.contact') }}</p>
          <p class="mt-1">{{ request.contactName }}</p>
          <p>{{ request.contactEmail }}</p>
          <p v-if="request.notes" class="mt-2 whitespace-pre-line">{{ request.notes }}</p>
        </div>
      </aside>
    </div>
  </div>
</template>
