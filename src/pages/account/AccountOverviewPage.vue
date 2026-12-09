/** 账户概览页面。 */
<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query'
import { ArrowRight, MapPin, Package, Palette, ReceiptText, Sparkles } from 'lucide-vue-next'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import OrderStatusBadge from '@/components/order/OrderStatusBadge.vue'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/ui/EmptyState.vue'
import Skeleton from '@/components/ui/Skeleton.vue'
import { listOrders } from '@/services/order.service'
import { listDesigns } from '@/services/design-storage'
import { useAuthStore } from '@/stores/auth'
import { Currency, OrderStatus } from '@/types'
import { formatDate } from '@/utils/date'
import { formatMoney } from '@/utils/money'

const auth = useAuthStore()
const { t } = useI18n()

const { data: orders, isPending } = useQuery({
  queryKey: computed(() => ['account-orders', auth.user?.id]),
  queryFn: () => listOrders({ userId: auth.user?.id, pageSize: 20 }),
  enabled: computed(() => Boolean(auth.user)),
})

const { data: designs } = useQuery({
  queryKey: ['account-designs'],
  queryFn: listDesigns,
})

/** 未取消的有效订单。 */
const validOrders = computed(() =>
  (orders.value?.items ?? []).filter((order) => order.status !== OrderStatus.Cancelled),
)

/** 累计消费金额。 */
const totalSpent = computed(() => validOrders.value.reduce((sum, order) => sum + order.total, 0))

/** 最近一笔订单。 */
const latestOrder = computed(() => orders.value?.items[0])

/** 最近保存的设计。 */
const latestDesign = computed(() => designs.value?.[0])
</script>

<template>
  <div>
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">{{ t('account.yourStudio') }}</p>
        <h1 class="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          {{ t('account.greeting', { name: auth.user?.name.split(' ')[0] ?? '' }) }}
        </h1>
        <p class="mt-2 text-sm text-ink-muted">{{ t('account.intro') }}</p>
      </div>
      <RouterLink to="/studio">
        <Button variant="dark">
          <Sparkles class="size-4" aria-hidden="true" />
          {{ t('account.newDesign') }}
        </Button>
      </RouterLink>
    </div>

    <div class="mt-7 grid gap-3 sm:grid-cols-3">
      <div class="rounded-2xl border border-line bg-cream p-5">
        <ReceiptText class="size-4 text-brand-500" aria-hidden="true" />
        <p class="mt-3 font-display text-3xl font-semibold text-ink">{{ orders?.total ?? 0 }}</p>
        <p class="mt-0.5 text-[11px] text-ink-muted">{{ t('account.ordersPlaced') }}</p>
      </div>
      <div class="rounded-2xl border border-line bg-cream p-5">
        <Package class="size-4 text-brand-500" aria-hidden="true" />
        <p class="mt-3 font-display text-3xl font-semibold text-ink">
          {{ formatMoney(totalSpent, Currency.USD) }}
        </p>
        <p class="mt-0.5 text-[11px] text-ink-muted">{{ t('account.lifetimeSpend') }}</p>
      </div>
      <div class="rounded-2xl border border-line bg-cream p-5">
        <Palette class="size-4 text-brand-500" aria-hidden="true" />
        <p class="mt-3 font-display text-3xl font-semibold text-ink">{{ designs?.length ?? 0 }}</p>
        <p class="mt-0.5 text-[11px] text-ink-muted">{{ t('account.savedDesignsCount') }}</p>
      </div>
    </div>

    <div class="mt-8 grid gap-6 lg:grid-cols-2">
      <section class="rounded-3xl border border-line bg-cream p-5 sm:p-6">
        <div class="flex items-center justify-between">
          <h2 class="font-display text-xl font-semibold text-ink">
            {{ t('account.latestOrder') }}
          </h2>
          <RouterLink
            to="/account/orders"
            class="text-[11px] font-semibold text-ink underline underline-offset-4"
          >
            {{ t('account.allOrders') }}
          </RouterLink>
        </div>

        <div v-if="isPending" class="mt-4 space-y-3">
          <Skeleton class="h-24 rounded-2xl" />
        </div>

        <div v-else-if="latestOrder" class="mt-4">
          <div class="flex items-center justify-between gap-3">
            <div>
              <p class="text-sm font-semibold text-ink">{{ latestOrder.number }}</p>
              <p class="text-[11px] text-ink-muted">{{ formatDate(latestOrder.createdAt) }}</p>
            </div>
            <OrderStatusBadge :status="latestOrder.status" />
          </div>

          <div class="mt-4 flex items-center gap-2">
            <img
              v-for="item in latestOrder.items.slice(0, 3)"
              :key="item.id"
              :src="item.imageUrl"
              :alt="item.productName"
              class="size-14 rounded-xl border border-line bg-[#efe9df] object-cover"
            />
            <div class="ml-auto text-right">
              <p class="text-sm font-semibold text-ink">
                {{ formatMoney(latestOrder.total, latestOrder.currency) }}
              </p>
              <p class="text-[10px] text-ink-muted">
                {{ latestOrder.items.length }} item{{ latestOrder.items.length === 1 ? '' : 's' }}
              </p>
            </div>
          </div>

          <RouterLink :to="`/account/orders/${latestOrder.number}`" class="mt-4 block">
            <Button variant="outline" size="sm" block>
              {{ t('account.viewDetails') }}
              <ArrowRight class="size-3.5" aria-hidden="true" />
            </Button>
          </RouterLink>
        </div>

        <EmptyState
          v-else
          class="!py-8"
          :title="t('account.noOrders')"
          :description="t('account.noOrdersBody')"
        >
          <template #action>
            <RouterLink to="/products"
              ><Button size="sm">{{ t('account.shopBlanks') }}</Button></RouterLink
            >
          </template>
        </EmptyState>
      </section>

      <section class="rounded-3xl border border-line bg-cream p-5 sm:p-6">
        <div class="flex items-center justify-between">
          <h2 class="font-display text-xl font-semibold text-ink">
            {{ t('account.latestDesign') }}
          </h2>
          <RouterLink
            to="/account/designs"
            class="text-[11px] font-semibold text-ink underline underline-offset-4"
          >
            {{ t('account.allDesigns') }}
          </RouterLink>
        </div>

        <div v-if="latestDesign" class="mt-4">
          <RouterLink
            :to="{
              name: 'studio',
              params: { slug: latestDesign.productId },
              query: { design: latestDesign.id },
            }"
            class="block overflow-hidden rounded-2xl border border-line bg-[#efe9df]"
          >
            <img
              :src="latestDesign.thumbnail"
              :alt="latestDesign.name"
              class="aspect-[4/3] w-full object-cover"
            />
          </RouterLink>
          <div class="mt-3 flex items-center justify-between">
            <div>
              <p class="text-sm font-semibold text-ink">{{ latestDesign.name }}</p>
              <p class="text-[11px] text-ink-muted">
                {{ t('accountDesigns.updated', { date: formatDate(latestDesign.updatedAt) }) }}
              </p>
            </div>
            <RouterLink
              :to="{
                name: 'studio',
                params: { slug: latestDesign.productId },
                query: { design: latestDesign.id },
              }"
            >
              <Button size="sm" variant="outline">{{ t('account.open') }}</Button>
            </RouterLink>
          </div>
        </div>

        <EmptyState
          v-else
          class="!py-8"
          :title="t('account.noDesigns')"
          :description="t('account.noDesignsBody')"
        >
          <template #action>
            <RouterLink to="/studio"
              ><Button size="sm">{{ t('account.openStudio') }}</Button></RouterLink
            >
          </template>
        </EmptyState>
      </section>
    </div>

    <section class="mt-6 rounded-3xl border border-line bg-cream p-5 sm:p-6">
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div class="flex items-start gap-3">
          <span class="grid size-9 place-items-center rounded-full bg-paper-deep">
            <MapPin class="size-4 text-ink" aria-hidden="true" />
          </span>
          <div>
            <p class="text-sm font-semibold text-ink">{{ t('account.defaultAddress') }}</p>
            <p v-if="auth.user?.defaultAddress" class="mt-1 text-xs leading-relaxed text-ink-muted">
              {{ auth.user.defaultAddress.line1 }}<br />
              {{ auth.user.defaultAddress.city }}, {{ auth.user.defaultAddress.region }}
              {{ auth.user.defaultAddress.postalCode }}<br />
              {{ auth.user.defaultAddress.countryCode }}
            </p>
            <p v-else class="mt-1 text-xs text-ink-muted">{{ t('account.noAddress') }}</p>
          </div>
        </div>
        <RouterLink to="/account/settings">
          <Button variant="outline" size="sm">{{ t('account.manageProfile') }}</Button>
        </RouterLink>
      </div>
    </section>
  </div>
</template>
