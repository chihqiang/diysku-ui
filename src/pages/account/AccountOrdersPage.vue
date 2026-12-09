/** 账户中的订单列表页面。 */
<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query'
import { ArrowRight, Package } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import OrderStatusBadge from '@/components/order/OrderStatusBadge.vue'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/ui/EmptyState.vue'
import Skeleton from '@/components/ui/Skeleton.vue'
import { listOrders } from '@/services/order.service'
import { useAuthStore } from '@/stores/auth'
import { OrderStatus } from '@/types'
import { cn } from '@/utils/cn'
import { formatDate } from '@/utils/date'
import { formatMoney } from '@/utils/money'
import { useLabels } from '@/composables/useLabels'

const auth = useAuthStore()
const { t } = useI18n()
const labels = useLabels()
const statusFilter = ref<OrderStatus | 'all'>('all')

const filters = computed<{ label: string; value: OrderStatus | 'all' }[]>(() => [
  { label: t('accountOrders.all'), value: 'all' },
  { label: t('accountOrders.inProduction'), value: OrderStatus.Processing },
  { label: t('accountOrders.shipped'), value: OrderStatus.Shipped },
  { label: t('accountOrders.delivered'), value: OrderStatus.Delivered },
  { label: t('accountOrders.cancelled'), value: OrderStatus.Cancelled },
])

const { data, isPending } = useQuery({
  queryKey: computed(() => ['account-order-list', auth.user?.id, statusFilter.value]),
  queryFn: () =>
    listOrders({
      userId: auth.user?.id,
      pageSize: 50,
      status: statusFilter.value === 'all' ? undefined : statusFilter.value,
    }),
  enabled: computed(() => Boolean(auth.user)),
})
</script>

<template>
  <div>
    <div>
      <p class="eyebrow">{{ t('accountOrders.eyebrow') }}</p>
      <h1 class="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
        {{ t('accountOrders.title') }}
      </h1>
      <p class="mt-2 text-sm text-ink-muted">{{ t('accountOrders.intro') }}</p>
    </div>

    <div class="no-scrollbar mt-6 flex gap-1.5 overflow-x-auto pb-1">
      <button
        v-for="filter in filters"
        :key="filter.value"
        type="button"
        :class="
          cn(
            'shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors',
            statusFilter === filter.value
              ? 'bg-ink text-paper'
              : 'border border-line text-ink-soft hover:border-ink/30 hover:text-ink',
          )
        "
        @click="statusFilter = filter.value"
      >
        {{ filter.label }}
      </button>
    </div>

    <div v-if="isPending" class="mt-6 space-y-3">
      <Skeleton v-for="index in 3" :key="index" class="h-36 rounded-3xl" />
    </div>

    <div v-else-if="data?.items.length" class="mt-6 space-y-3">
      <article
        v-for="order in data.items"
        :key="order.id"
        class="rounded-3xl border border-line bg-cream p-5 sm:p-6"
      >
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div class="flex items-center gap-2.5">
              <h2 class="font-display text-xl font-semibold text-ink">{{ order.number }}</h2>
              <OrderStatusBadge :status="order.status" />
            </div>
            <p class="mt-1 text-[11px] text-ink-muted">
              {{ t('accountOrders.placed', { date: formatDate(order.createdAt) }) }} ·
              {{ t('accountOrders.itemCount', { count: order.items.length }) }}
            </p>
          </div>
          <div class="text-right">
            <p class="font-semibold text-ink">{{ formatMoney(order.total, order.currency) }}</p>
            <p class="text-[10px] text-ink-muted">
              {{ labels.paymentMethod(order.paymentMethod) }}
            </p>
          </div>
        </div>

        <div
          class="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4"
        >
          <div class="flex items-center gap-2">
            <img
              v-for="item in order.items.slice(0, 4)"
              :key="item.id"
              :src="item.imageUrl"
              :alt="item.productName"
              class="size-12 rounded-xl border border-line bg-[#efe9df] object-cover"
            />
            <p class="ml-1 max-w-[200px] truncate text-xs text-ink-muted">
              {{ order.items.map((item) => item.productName).join(', ') }}
            </p>
          </div>
          <RouterLink :to="`/account/orders/${order.number}`">
            <Button variant="outline" size="sm">
              {{ t('common.viewOrder') }}
              <ArrowRight class="size-3.5" aria-hidden="true" />
            </Button>
          </RouterLink>
        </div>
      </article>
    </div>

    <EmptyState
      v-else
      class="mt-8 rounded-3xl border border-line bg-cream"
      :title="t('accountOrders.emptyTitle')"
      :description="t('accountOrders.emptyBody')"
    >
      <template #icon>
        <Package class="size-7" aria-hidden="true" />
      </template>
      <template #action>
        <RouterLink to="/products"
          ><Button>{{ t('accountOrders.browseProducts') }}</Button></RouterLink
        >
      </template>
    </EmptyState>
  </div>
</template>
