<script setup lang="ts">
import { ArrowUpRight, ClipboardList } from 'lucide-vue-next'
import { useQuery } from '@tanstack/vue-query'
import { useI18n } from 'vue-i18n'

import Badge from '@/components/ui/Badge.vue'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/ui/EmptyState.vue'
import Skeleton from '@/components/ui/Skeleton.vue'
import { useLabels } from '@/composables/useLabels'
import { listOutlineRequests } from '@/services/outline-request.service'
import { useAuthStore } from '@/stores/auth'
import { formatDate } from '@/utils/date'
import { formatMoney } from '@/utils/money'
import { Currency } from '@/types'

const auth = useAuthStore()
const labels = useLabels()
const { t } = useI18n()

const { data: requests, isPending } = useQuery({
  queryKey: ['account-outline-requests', auth.user?.id],
  queryFn: () => listOutlineRequests({ userId: auth.user?.id }),
  enabled: Boolean(auth.user?.id),
})
</script>

<template>
  <div>
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">{{ t('outlineRequests.title') }}</p>
        <h1 class="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          {{ t('outlineRequests.title') }}
        </h1>
        <p class="mt-2 max-w-2xl text-sm text-ink-muted">{{ t('outlineRequests.intro') }}</p>
      </div>
      <RouterLink to="/outline"
        ><Button variant="dark">{{ t('outlineRequests.newRequest') }}</Button></RouterLink
      >
    </div>

    <div v-if="isPending" class="mt-7 grid gap-4">
      <Skeleton v-for="index in 3" :key="index" class="h-32 rounded-3xl" />
    </div>

    <div v-else-if="requests?.length" class="mt-7 grid gap-4">
      <article
        v-for="request in requests"
        :key="request.id"
        class="rounded-3xl border border-line bg-cream p-4 sm:p-5"
      >
        <div class="flex flex-wrap items-start gap-4">
          <div class="size-24 shrink-0 overflow-hidden rounded-2xl border border-line bg-[#efe9df]">
            <img
              :src="request.previewUrl"
              :alt="request.sourceName"
              class="size-full object-contain"
            />
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <h2 class="text-sm font-semibold text-ink">{{ request.number }}</h2>
              <Badge tone="outline">{{ labels.outlineStatus(request.status) }}</Badge>
            </div>
            <p class="mt-1 text-[11px] text-ink-muted">
              {{ t('outlineRequests.submitted', { date: formatDate(request.createdAt) }) }}
            </p>
            <p class="mt-2 text-[11px] text-ink-muted">{{ request.sourceName }}</p>
            <p v-if="request.quoteAmount !== undefined" class="mt-2 text-sm font-semibold text-ink">
              {{ formatMoney(request.quoteAmount, Currency.USD) }}
              <span class="ml-1 text-[10px] font-normal text-ink-muted">
                · {{ t('outlineRequests.leadDays', { count: request.leadTimeDays ?? 0 }) }}
              </span>
            </p>
            <p v-else class="mt-2 text-[11px] text-ink-muted">
              {{ t('outlineRequests.quotePending') }}
            </p>
          </div>
          <RouterLink
            :to="{ name: 'account-outline-request-detail', params: { id: request.id } }"
            class="shrink-0"
          >
            <Button variant="outline" size="sm">
              {{ t('outlineRequests.view') }}
              <ArrowUpRight class="size-3.5" aria-hidden="true" />
            </Button>
          </RouterLink>
        </div>
      </article>
    </div>

    <EmptyState
      v-else
      class="mt-7 rounded-3xl border border-line bg-cream"
      :title="t('outlineRequests.emptyTitle')"
      :description="t('outlineRequests.emptyBody')"
    >
      <template #icon><ClipboardList class="size-7" aria-hidden="true" /></template>
      <template #action>
        <RouterLink to="/outline"
          ><Button>{{ t('outlineRequests.newRequest') }}</Button></RouterLink
        >
      </template>
    </EmptyState>
  </div>
</template>
