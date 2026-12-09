/** 后台仪表盘页面。 */
<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query'
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Palette,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-vue-next'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useLabels } from '@/composables/useLabels'

import OrderStatusBadge from '@/components/order/OrderStatusBadge.vue'
import Badge from '@/components/ui/Badge.vue'
import { Button } from '@/components/ui/button'
import Skeleton from '@/components/ui/Skeleton.vue'
import { getDashboardStats, listOrders } from '@/services/order.service'
import { Currency, OrderStatus } from '@/types'
import { formatDate } from '@/utils/date'
import { formatMoney } from '@/utils/money'

const { t } = useI18n()
const labels = useLabels()

const { data: stats, isPending } = useQuery({
  queryKey: ['admin-dashboard'],
  queryFn: getDashboardStats,
})

const { data: recentOrders } = useQuery({
  queryKey: ['admin-recent-orders'],
  queryFn: () => listOrders({ pageSize: 5 }),
})

/** 收入数据最大值，用于图表刻度。 */
const maxRevenue = computed(() =>
  Math.max(1, ...(stats.value?.revenueByDay.map((point) => point.revenue) ?? [1])),
)

/** 各状态订单数量最大值，用于图表刻度。 */
const statusTotal = computed(() =>
  Math.max(
    1,
    Object.values(stats.value?.statusBreakdown ?? {}).reduce((sum, count) => sum + count, 0),
  ),
)

/** 仪表盘统计卡片数据。 */
const cards = computed(() => [
  {
    label: t('admin.revenue30'),
    value: formatMoney(stats.value?.revenue ?? 0, Currency.USD),
    change: stats.value?.revenueChange ?? 0,
    icon: TrendingUp,
  },
  {
    label: t('admin.orders30'),
    value: String(stats.value?.orders ?? 0),
    change: stats.value?.ordersChange ?? 0,
    icon: ShoppingBag,
  },
  {
    label: t('admin.customers'),
    value: String(stats.value?.customers ?? 0),
    change: stats.value?.customersChange ?? 0,
    icon: Users,
  },
  {
    label: t('admin.savedDesigns'),
    value: String(stats.value?.designs ?? 0),
    change: stats.value?.designsChange ?? 0,
    icon: Palette,
  },
])
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">{{ t('admin.overview') }}</p>
        <h2 class="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          {{ t('admin.today') }}
        </h2>
        <p class="mt-1.5 text-xs text-ink-muted">
          {{ t('admin.todaySub') }}
        </p>
      </div>
      <div class="flex gap-2">
        <RouterLink to="/admin/products"
          ><Button variant="outline" size="sm">{{ t('admin.manageProducts') }}</Button></RouterLink
        >
        <RouterLink to="/admin/orders"
          ><Button size="sm">{{ t('admin.viewOrders') }}</Button></RouterLink
        >
      </div>
    </div>

    <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <div
        v-for="card in cards"
        :key="card.label"
        class="rounded-2xl border border-line bg-cream p-5"
      >
        <div class="flex items-center justify-between">
          <span class="grid size-8 place-items-center rounded-full bg-paper-deep">
            <component :is="card.icon" class="size-4 text-ink" aria-hidden="true" />
          </span>
          <span
            class="inline-flex items-center gap-0.5 rounded-full px-2 py-1 text-[10px] font-bold"
            :class="card.change >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'"
          >
            <ArrowUpRight v-if="card.change >= 0" class="size-3" aria-hidden="true" />
            <ArrowDownRight v-else class="size-3" aria-hidden="true" />
            {{ Math.abs(card.change).toFixed(1) }}%
          </span>
        </div>
        <p class="mt-4 font-display text-3xl font-semibold text-ink">
          <Skeleton v-if="isPending" class="h-8 w-24" />
          <template v-else>{{ card.value }}</template>
        </p>
        <p class="mt-1 text-[11px] text-ink-muted">{{ card.label }}</p>
      </div>
    </div>

    <div class="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
      <!-- 销售图表 -->
      <section class="rounded-2xl border border-line bg-cream p-5 sm:p-6">
        <div class="flex items-start justify-between gap-4">
          <div>
            <h3 class="font-display text-xl font-semibold text-ink">{{ t('admin.revenue') }}</h3>
            <p class="mt-0.5 text-[11px] text-ink-muted">{{ t('admin.revenueSub') }}</p>
          </div>
          <Badge tone="lime">{{ stats ? formatMoney(stats.revenue, Currency.USD) : '—' }}</Badge>
        </div>

        <div v-if="stats" class="mt-8 flex h-48 items-end gap-1.5 sm:gap-2.5">
          <div
            v-for="point in stats.revenueByDay"
            :key="point.date"
            class="group relative flex h-full flex-1 flex-col justify-end"
            :title="`${formatDate(point.date)} · ${formatMoney(point.revenue, Currency.USD)} · ${point.orders} orders`"
          >
            <div
              class="w-full rounded-t-md bg-brand-500/20 transition-colors group-hover:bg-brand-500"
              :style="{ height: `${Math.max(3, (point.revenue / maxRevenue) * 100)}%` }"
            />
          </div>
        </div>
        <div v-else class="mt-8 h-48 animate-pulse rounded-xl bg-ink/5" />

        <div class="mt-3 flex justify-between text-[9px] text-ink-muted">
          <span>{{
            stats
              ? formatDate(stats.revenueByDay[0]?.date ?? new Date().toISOString(), 'MMM d')
              : ''
          }}</span>
          <span>{{
            stats
              ? formatDate(stats.revenueByDay.at(-1)?.date ?? new Date().toISOString(), 'MMM d')
              : ''
          }}</span>
        </div>
      </section>

      <!-- 热销商品 -->
      <section class="rounded-2xl border border-line bg-cream p-5 sm:p-6">
        <div class="flex items-center justify-between">
          <h3 class="font-display text-xl font-semibold text-ink">{{ t('admin.topProducts') }}</h3>
          <RouterLink
            to="/admin/products"
            class="text-[10px] font-semibold text-ink underline underline-offset-4"
          >
            {{ t('admin.allProducts') }}
          </RouterLink>
        </div>
        <ul v-if="stats" class="mt-4 space-y-3">
          <li
            v-for="product in stats.topProducts"
            :key="product.productId"
            class="flex items-center gap-3"
          >
            <img
              :src="product.imageUrl"
              :alt="product.name"
              class="size-10 rounded-lg border border-line bg-[#efe9df] object-cover"
            />
            <div class="min-w-0 flex-1">
              <p class="truncate text-xs font-semibold text-ink">
                {{ product.name }}
              </p>
              <p class="text-[10px] text-ink-muted">
                {{ t('admin.sold', { count: product.sold }) }}
              </p>
            </div>
            <span class="text-xs font-semibold text-ink">{{
              formatMoney(product.revenue, Currency.USD)
            }}</span>
          </li>
        </ul>
        <div v-else class="mt-4 space-y-3">
          <Skeleton v-for="index in 4" :key="index" class="h-10 rounded-lg" />
        </div>
      </section>
    </div>

    <div class="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
      <!-- 最近订单 -->
      <section class="overflow-hidden rounded-2xl border border-line bg-cream">
        <div class="flex items-center justify-between border-b border-line px-5 py-4">
          <h3 class="font-display text-xl font-semibold text-ink">{{ t('admin.recentOrders') }}</h3>
          <RouterLink
            to="/admin/orders"
            class="inline-flex items-center gap-1 text-[10px] font-semibold text-ink"
          >
            {{ t('common.viewAll') }}
            <ArrowRight class="size-3" aria-hidden="true" />
          </RouterLink>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full min-w-[560px] text-left text-xs">
            <thead class="bg-paper/60 text-[9px] tracking-[0.1em] text-ink-muted uppercase">
              <tr>
                <th class="px-5 py-2.5 font-semibold">{{ t('admin.orders') }}</th>
                <th class="px-3 py-2.5 font-semibold">{{ t('admin.customer') }}</th>
                <th class="px-3 py-2.5 font-semibold">{{ t('admin.status') }}</th>
                <th class="px-5 py-2.5 text-right font-semibold">{{ t('admin.total') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="order in recentOrders?.items ?? []"
                :key="order.id"
                class="border-t border-line/70"
              >
                <td class="px-5 py-3">
                  <p class="font-semibold text-ink">{{ order.number }}</p>
                  <p class="text-[10px] text-ink-muted">{{ formatDate(order.createdAt) }}</p>
                </td>
                <td class="px-3 py-3">
                  <p class="text-ink">
                    {{ order.customer.firstName }} {{ order.customer.lastName }}
                  </p>
                  <p class="text-[10px] text-ink-muted">{{ order.customer.email }}</p>
                </td>
                <td class="px-3 py-3"><OrderStatusBadge :status="order.status" /></td>
                <td class="px-5 py-3 text-right font-semibold text-ink">
                  {{ formatMoney(order.total, order.currency) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- 状态分布 -->
      <section class="rounded-2xl border border-line bg-cream p-5 sm:p-6">
        <div class="flex items-baseline justify-between">
          <h3 class="font-display text-xl font-semibold text-ink">{{ t('admin.orderStatus') }}</h3>
          <span class="text-[9px] tracking-[0.1em] text-ink-muted uppercase">{{
            t('admin.allTime')
          }}</span>
        </div>
        <div v-if="stats" class="mt-5 space-y-3.5">
          <div v-for="(count, status) in stats.statusBreakdown" :key="status">
            <div class="flex items-center justify-between text-[11px]">
              <span class="text-ink-soft">{{ labels.orderStatus(status as OrderStatus) }}</span>
              <span class="font-semibold text-ink">{{ count }}</span>
            </div>
            <div class="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink/5">
              <div
                class="h-full rounded-full bg-ink"
                :style="{ width: `${(count / statusTotal) * 100}%` }"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
