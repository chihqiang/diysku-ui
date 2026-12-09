/** 后台订单管理页面。 */
<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { useDebounce } from '@vueuse/core'
import { Eye, Search } from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import OrderStatusBadge from '@/components/order/OrderStatusBadge.vue'
import Badge from '@/components/ui/Badge.vue'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/ui/EmptyState.vue'
import Input from '@/components/ui/Input.vue'
import Pagination from '@/components/ui/Pagination.vue'
import Select from '@/components/ui/Select.vue'
import SideSheet from '@/components/ui/SideSheet.vue'
import Skeleton from '@/components/ui/Skeleton.vue'
import { listOrders, updateOrderStatus } from '@/services/order.service'
import { OrderStatus, PaymentMethod, PaymentStatus } from '@/types'
import { useLabels } from '@/composables/useLabels'
import type { Order } from '@/types'
import { formatDate, formatDateTime } from '@/utils/date'
import { formatMoney } from '@/utils/money'

const queryClient = useQueryClient()
const { t } = useI18n()
const labels = useLabels()
const searchInput = ref('')
const debouncedSearch = useDebounce(searchInput, 300)
const statusFilter = ref<OrderStatus | 'all'>('all')
const page = ref(1)
const selected = ref<Order | null>(null)
const drawerOpen = ref(false)
const statusDraft = ref<OrderStatus>(OrderStatus.Pending)

/**
 * 搜索词或状态筛选变化时重置到第一页。
 */
watch([debouncedSearch, statusFilter], () => {
  page.value = 1
})

const { data, isPending } = useQuery({
  queryKey: computed(() => ['admin-orders', debouncedSearch.value, statusFilter.value, page.value]),
  queryFn: () =>
    listOrders({
      search: debouncedSearch.value || undefined,
      status: statusFilter.value === 'all' ? undefined : statusFilter.value,
      page: page.value,
      pageSize: 10,
    }),
})

/** 订单状态筛选选项。 */
const statusOptions = computed(() =>
  Object.values(OrderStatus).map((status) => ({
    label: labels.orderStatus(status),
    value: status,
  })),
)

const updateMutation = useMutation({
  mutationFn: () => updateOrderStatus(selected.value?.id ?? '', statusDraft.value),
  onSuccess: async (order) => {
    selected.value = order
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-recent-orders'] }),
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
      queryClient.invalidateQueries({ queryKey: ['account-order-list'] }),
    ])
    toast.success(t('admin.orderUpdated'))
  },
  onError: () => toast.error(t('admin.orderUpdateError')),
})

/**
 * 打开订单详情抽屉。
 */
function openOrder(order: Order): void {
  selected.value = order
  statusDraft.value = order.status
  drawerOpen.value = true
}

/**
 * 提交所选的订单状态变更。
 */
function applyStatus(): void {
  if (!selected.value) return
  updateMutation.mutate()
}

/**
 * 应用订单状态筛选条件。
 */
function setStatusFilter(value: string | undefined): void {
  statusFilter.value = (value as OrderStatus | 'all' | undefined) ?? 'all'
}

/**
 * 暂存订单状态筛选条件。
 */
function setStatusDraft(value: string | undefined): void {
  statusDraft.value = (value as OrderStatus | undefined) ?? OrderStatus.Pending
}
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">{{ t('admin.operations') }}</p>
        <h2 class="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          {{ t('admin.orders') }}
        </h2>
        <p class="mt-1.5 text-xs text-ink-muted">
          {{ t('admin.ordersIntro', { count: data?.total ?? 0 }) }}
        </p>
      </div>
    </div>

    <div
      class="flex flex-col gap-3 rounded-2xl border border-line bg-cream p-3 sm:flex-row sm:items-center"
    >
      <div class="relative flex-1">
        <Search
          class="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
          aria-hidden="true"
        />
        <Input v-model="searchInput" :placeholder="t('admin.searchOrders')" class="h-10 pl-9" />
      </div>
      <div class="flex items-center gap-2">
        <Select
          :model-value="statusFilter"
          :options="[{ label: t('admin.allStatuses'), value: 'all' }, ...statusOptions]"
          class="h-10 w-44"
          @update:model-value="setStatusFilter"
        />
      </div>
    </div>

    <div class="overflow-hidden rounded-2xl border border-line bg-cream">
      <div class="overflow-x-auto">
        <table class="w-full min-w-[820px] text-left text-xs">
          <thead class="bg-paper/60 text-[9px] tracking-[0.1em] text-ink-muted uppercase">
            <tr>
              <th class="px-5 py-3 font-semibold">{{ t('admin.orders') }}</th>
              <th class="px-3 py-3 font-semibold">{{ t('admin.customer') }}</th>
              <th class="px-3 py-3 font-semibold">{{ t('admin.items') }}</th>
              <th class="px-3 py-3 font-semibold">{{ t('admin.payment') }}</th>
              <th class="px-3 py-3 font-semibold">{{ t('admin.status') }}</th>
              <th class="px-3 py-3 text-right font-semibold">{{ t('admin.total') }}</th>
              <th class="px-5 py-3 text-right font-semibold"></th>
            </tr>
          </thead>
          <tbody>
            <template v-if="isPending">
              <tr v-for="index in 6" :key="index" class="border-t border-line/70">
                <td colspan="7" class="px-5 py-3"><Skeleton class="h-8 rounded-lg" /></td>
              </tr>
            </template>
            <template v-else>
              <tr
                v-for="order in data?.items ?? []"
                :key="order.id"
                class="cursor-pointer border-t border-line/70 transition-colors hover:bg-paper/50"
                @click="openOrder(order)"
              >
                <td class="px-5 py-3.5">
                  <p class="font-semibold text-ink">{{ order.number }}</p>
                  <p class="text-[10px] text-ink-muted">{{ formatDate(order.createdAt) }}</p>
                </td>
                <td class="px-3 py-3.5">
                  <p class="text-ink">
                    {{ order.customer.firstName }} {{ order.customer.lastName }}
                  </p>
                  <p class="text-[10px] text-ink-muted">{{ order.customer.email }}</p>
                </td>
                <td class="px-3 py-3.5 text-ink-soft">{{ order.items.length }}</td>
                <td class="px-3 py-3.5">
                  <Badge
                    :tone="
                      order.paymentStatus === PaymentStatus.Paid
                        ? 'success'
                        : order.paymentStatus === PaymentStatus.Refunded
                          ? 'danger'
                          : 'warning'
                    "
                  >
                    {{ labels.paymentStatus(order.paymentStatus) }}
                  </Badge>
                </td>
                <td class="px-3 py-3.5"><OrderStatusBadge :status="order.status" /></td>
                <td class="px-3 py-3.5 text-right font-semibold text-ink">
                  {{ formatMoney(order.total, order.currency) }}
                </td>
                <td class="px-5 py-3.5 text-right">
                  <button
                    type="button"
                    class="inline-flex items-center gap-1 text-[10px] font-semibold text-ink hover:text-brand-600"
                    @click.stop="openOrder(order)"
                  >
                    <Eye class="size-3.5" aria-hidden="true" />
                    {{ t('common.viewOrder') }}
                  </button>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>

      <EmptyState
        v-if="!isPending && !data?.items.length"
        :title="t('admin.noOrders')"
        :description="t('admin.noOrdersBody')"
      />
    </div>

    <Pagination
      v-if="data && data.pageCount > 1"
      :page="data.page"
      :page-count="data.pageCount"
      @update:page="page = $event"
    />

    <!-- 订单抽屉 -->
    <SideSheet
      v-model:open="drawerOpen"
      :title="selected?.number ?? t('admin.orders')"
      :description="selected ? t('admin.placed', { date: formatDateTime(selected.createdAt) }) : ''"
      class="max-w-lg"
    >
      <div v-if="selected" class="space-y-5 p-5">
        <div class="flex flex-wrap items-center gap-2">
          <OrderStatusBadge :status="selected.status" />
          <Badge tone="outline">{{ labels.paymentStatus(selected.paymentStatus) }}</Badge>
          <Badge :tone="selected.paymentMethod === PaymentMethod.PayPal ? 'brand' : 'neutral'">
            {{ labels.paymentMethod(selected.paymentMethod) }}
          </Badge>
        </div>

        <div class="rounded-2xl bg-paper p-4">
          <p class="text-[9px] font-bold tracking-[0.14em] text-ink-muted uppercase">
            {{ t('admin.customer') }}
          </p>
          <p class="mt-1.5 text-sm font-semibold text-ink">
            {{ selected.customer.firstName }} {{ selected.customer.lastName }}
          </p>
          <p class="text-[11px] text-ink-muted">{{ selected.customer.email }}</p>
          <p class="mt-2 text-[11px] leading-relaxed text-ink-muted">
            {{ selected.shippingAddress.line1 }}<br />
            <template v-if="selected.shippingAddress.line2"
              >{{ selected.shippingAddress.line2 }}<br
            /></template>
            {{ selected.shippingAddress.city }}, {{ selected.shippingAddress.region }}
            {{ selected.shippingAddress.postalCode }}<br />
            {{ selected.shippingAddress.countryCode }}
          </p>
        </div>

        <div>
          <p class="text-[9px] font-bold tracking-[0.14em] text-ink-muted uppercase">
            {{ t('admin.items') }}
          </p>
          <ul class="mt-2 divide-y divide-line">
            <li v-for="item in selected.items" :key="item.id" class="flex gap-3 py-3">
              <img
                :src="item.imageUrl"
                :alt="item.productName"
                class="size-12 rounded-lg border border-line bg-[#efe9df] object-cover"
              />
              <div class="min-w-0 flex-1">
                <p class="truncate text-xs font-semibold text-ink">
                  {{ item.productName }}
                </p>
                <p class="text-[10px] text-ink-muted">
                  {{
                    t('accountOrderDetail.qty', {
                      count: item.quantity,
                      price: formatMoney(item.unitPrice, selected.currency),
                    })
                  }}
                </p>
                <p v-if="item.design" class="text-[10px] text-brand-600">
                  {{ t('accountOrderDetail.customDesign') }}
                </p>
              </div>
              <span class="text-xs font-semibold text-ink">{{
                formatMoney(item.lineTotal, selected.currency)
              }}</span>
            </li>
          </ul>
        </div>

        <div class="rounded-2xl border border-line p-4">
          <dl class="space-y-2 text-[11px]">
            <div class="flex justify-between">
              <dt class="text-ink-muted">{{ t('common.subtotal') }}</dt>
              <dd class="font-semibold">{{ formatMoney(selected.subtotal, selected.currency) }}</dd>
            </div>
            <div v-if="selected.discount" class="flex justify-between text-brand-600">
              <dt>{{ t('common.discount') }}</dt>
              <dd class="font-semibold">
                −{{ formatMoney(selected.discount, selected.currency) }}
              </dd>
            </div>
            <div class="flex justify-between">
              <dt class="text-ink-muted">{{ t('common.shipping') }}</dt>
              <dd class="font-semibold">
                {{
                  selected.shipping === 0
                    ? t('common.free')
                    : formatMoney(selected.shipping, selected.currency)
                }}
              </dd>
            </div>
            <div class="flex justify-between">
              <dt class="text-ink-muted">{{ t('common.tax') }}</dt>
              <dd class="font-semibold">{{ formatMoney(selected.tax, selected.currency) }}</dd>
            </div>
            <div class="flex justify-between border-t border-line pt-2">
              <dt class="text-xs font-semibold text-ink">{{ t('common.total') }}</dt>
              <dd class="font-semibold text-ink">
                {{ formatMoney(selected.total, selected.currency) }}
              </dd>
            </div>
          </dl>
        </div>

        <div>
          <p class="text-[9px] font-bold tracking-[0.14em] text-ink-muted uppercase">
            {{ t('accountOrderDetail.timeline') }}
          </p>
          <ol class="mt-2 space-y-3">
            <li
              v-for="(event, index) in [...selected.timeline].reverse()"
              :key="index"
              class="flex gap-2.5"
            >
              <span class="mt-1 size-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
              <div>
                <p class="text-[11px] font-medium text-ink">
                  {{ labels.timelineLabel(event.label) }}
                </p>
                <p class="text-[10px] text-ink-muted">{{ formatDateTime(event.at) }}</p>
              </div>
            </li>
          </ol>
        </div>
      </div>

      <template #footer>
        <div v-if="selected" class="space-y-3">
          <div class="flex items-center gap-2">
            <Select
              :model-value="statusDraft"
              :options="statusOptions"
              class="h-10 flex-1"
              @update:model-value="setStatusDraft"
            />
            <Button
              size="sm"
              class="h-10"
              :loading="updateMutation.isPending.value"
              @click="applyStatus"
            >
              {{ t('admin.update') }}
            </Button>
          </div>
          <p class="text-[10px] text-ink-muted">
            {{ t('admin.statusNote') }}
          </p>
        </div>
      </template>
    </SideSheet>
  </div>
</template>
