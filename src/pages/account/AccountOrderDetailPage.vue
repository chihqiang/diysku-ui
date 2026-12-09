/** 账户中的订单详情页面。 */
<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query'
import { ArrowLeft, Check, CreditCard, Mail, MapPin, Truck } from 'lucide-vue-next'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'

import { SUPPORT_EMAIL } from '@/constants/app'
import OrderStatusBadge from '@/components/order/OrderStatusBadge.vue'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/ui/EmptyState.vue'
import Spinner from '@/components/ui/Spinner.vue'
import { getOrder } from '@/services/order.service'
import { useAuthStore } from '@/stores/auth'
import { OrderStatus } from '@/types'
import { useLabels } from '@/composables/useLabels'
import { formatDate, formatDateTime } from '@/utils/date'
import { formatMoney } from '@/utils/money'

const route = useRoute()
const auth = useAuthStore()
const { t } = useI18n()
const labels = useLabels()

/** 订单编号。 */
const number = computed(() => String(route.params.number ?? ''))

const { data: order, isPending } = useQuery({
  queryKey: computed(() => ['account-order', number.value]),
  queryFn: () => getOrder(number.value),
  enabled: computed(() => Boolean(number.value)),
})

/** 当前用户是否有权查看该订单。 */
const canAccess = computed(() => {
  const current = order.value
  if (!current || !auth.user) return false
  return (
    auth.isAdmin || current.userId === auth.user.id || current.customer.email === auth.user.email
  )
})

/** 标注当前节点的订单时间线。 */
const timelineWithCurrent = computed(() => {
  const current = order.value
  if (!current) return []
  return current.timeline.map((event, index) => ({
    ...event,
    done: true,
    current: index === current.timeline.length - 1,
  }))
})
</script>

<template>
  <div>
    <RouterLink
      to="/account/orders"
      class="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink"
    >
      <ArrowLeft class="size-3.5" aria-hidden="true" />
      {{ t('accountOrderDetail.allOrders') }}
    </RouterLink>

    <div v-if="isPending" class="flex justify-center py-20">
      <Spinner size="lg" />
    </div>

    <EmptyState
      v-else-if="!order || !canAccess"
      class="mt-6 rounded-3xl border border-line bg-cream"
      :title="t('accountOrderDetail.notFoundTitle')"
      :description="t('accountOrderDetail.notFoundBody')"
    >
      <template #action>
        <RouterLink to="/account/orders"
          ><Button>{{ t('accountOrderDetail.backOrders') }}</Button></RouterLink
        >
      </template>
    </EmptyState>

    <template v-else>
      <div class="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p class="eyebrow">{{ t('accountOrderDetail.orderDetails') }}</p>
          <div class="mt-2 flex flex-wrap items-center gap-3">
            <h1 class="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              {{ order.number }}
            </h1>
            <OrderStatusBadge :status="order.status" />
          </div>
          <p class="mt-2 text-xs text-ink-muted">
            {{
              t('accountOrderDetail.placed', { date: formatDate(order.createdAt, 'MMMM d, yyyy') })
            }}
            · {{ t('accountOrderDetail.updated', { date: formatDate(order.updatedAt) }) }}
          </p>
        </div>
        <div class="text-right">
          <p class="font-display text-2xl font-semibold text-ink">
            {{ formatMoney(order.total, order.currency) }}
          </p>
          <p class="text-[11px] text-ink-muted">{{ labels.paymentStatus(order.paymentStatus) }}</p>
        </div>
      </div>

      <div class="mt-7 grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        <div class="space-y-6">
          <section class="rounded-3xl border border-line bg-cream p-5 sm:p-6">
            <h2 class="font-display text-xl font-semibold text-ink">
              {{ t('accountOrderDetail.items') }}
            </h2>
            <ul class="mt-4 divide-y divide-line">
              <li v-for="item in order.items" :key="item.id" class="flex gap-4 py-4 first:pt-0">
                <img
                  :src="item.imageUrl"
                  :alt="item.productName"
                  class="size-16 rounded-xl border border-line bg-[#efe9df] object-cover"
                />
                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-semibold text-ink">
                    {{ item.productName }}
                  </p>
                  <p class="mt-0.5 text-[11px] text-ink-muted">
                    {{
                      item.options
                        .map(
                          (option) =>
                            `${labels.optionName(option.optionName)}: ${option.valueLabel}`,
                        )
                        .join(' · ')
                    }}
                  </p>
                  <p v-if="item.design" class="mt-0.5 text-[11px] font-medium text-brand-600">
                    {{ t('accountOrderDetail.customDesign') }} ·
                    {{ t('success.stages', { count: item.design.stageCount }) }}
                  </p>
                  <p class="mt-1 text-[11px] text-ink-muted">
                    {{
                      t('accountOrderDetail.qty', {
                        count: item.quantity,
                        price: formatMoney(item.unitPrice, order.currency),
                      })
                    }}
                  </p>
                </div>
                <span class="text-sm font-semibold text-ink">{{
                  formatMoney(item.lineTotal, order.currency)
                }}</span>
              </li>
            </ul>

            <dl class="space-y-2 border-t border-line pt-4 text-xs">
              <div class="flex justify-between">
                <dt class="text-ink-muted">{{ t('common.subtotal') }}</dt>
                <dd class="font-semibold text-ink">
                  {{ formatMoney(order.subtotal, order.currency) }}
                </dd>
              </div>
              <div v-if="order.discount" class="flex justify-between text-brand-600">
                <dt>{{ t('common.discount') }}</dt>
                <dd class="font-semibold">−{{ formatMoney(order.discount, order.currency) }}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-ink-muted">{{ t('common.shipping') }}</dt>
                <dd class="font-semibold text-ink">
                  {{
                    order.shipping === 0
                      ? t('common.free')
                      : formatMoney(order.shipping, order.currency)
                  }}
                </dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-ink-muted">{{ t('common.tax') }}</dt>
                <dd class="font-semibold text-ink">{{ formatMoney(order.tax, order.currency) }}</dd>
              </div>
              <div class="flex justify-between border-t border-line pt-2">
                <dt class="text-sm font-semibold text-ink">{{ t('common.total') }}</dt>
                <dd class="font-semibold text-ink">
                  {{ formatMoney(order.total, order.currency) }}
                </dd>
              </div>
            </dl>
          </section>

          <section class="rounded-3xl border border-line bg-cream p-5 sm:p-6">
            <h2 class="font-display text-xl font-semibold text-ink">
              {{ t('accountOrderDetail.timeline') }}
            </h2>
            <ol class="mt-4 space-y-0">
              <li
                v-for="(event, index) in timelineWithCurrent"
                :key="`${event.status}-${index}`"
                class="flex gap-3"
              >
                <div class="flex flex-col items-center">
                  <span
                    class="grid size-7 shrink-0 place-items-center rounded-full"
                    :class="event.current ? 'bg-brand-500 text-white' : 'bg-paper-deep text-ink'"
                  >
                    <Check class="size-3.5" aria-hidden="true" />
                  </span>
                  <span
                    v-if="index < timelineWithCurrent.length - 1"
                    class="my-1 w-px flex-1 bg-line"
                    aria-hidden="true"
                  />
                </div>
                <div class="pb-5">
                  <p class="text-sm font-semibold text-ink">
                    {{ labels.timelineLabel(event.label) }}
                  </p>
                  <p class="text-[11px] text-ink-muted">{{ formatDateTime(event.at) }}</p>
                </div>
              </li>
            </ol>
            <p
              v-if="order.status === OrderStatus.Processing"
              class="rounded-2xl bg-paper px-4 py-3 text-[11px] leading-relaxed text-ink-muted"
            >
              {{ t('accountOrderDetail.productionNote') }}
            </p>
          </section>
        </div>

        <div class="space-y-4">
          <section class="rounded-3xl border border-line bg-cream p-5 sm:p-6">
            <h2 class="text-sm font-semibold text-ink">{{ t('accountOrderDetail.delivery') }}</h2>
            <div class="mt-3 flex items-start gap-2.5 text-xs text-ink-muted">
              <MapPin class="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <p class="leading-relaxed">
                {{ order.shippingAddress.firstName }} {{ order.shippingAddress.lastName }}<br />
                {{ order.shippingAddress.line1 }}<br />
                <template v-if="order.shippingAddress.line2"
                  >{{ order.shippingAddress.line2 }}<br
                /></template>
                {{ order.shippingAddress.city }}, {{ order.shippingAddress.region }}
                {{ order.shippingAddress.postalCode }}<br />
                {{ order.shippingAddress.countryCode }}
              </p>
            </div>
            <div class="mt-3 flex items-center gap-2 text-xs text-ink-muted">
              <Truck class="size-3.5" aria-hidden="true" />
              {{ labels.shippingMethod(order.shippingMethod) }} {{ t('shipping.generic') }}
            </div>
            <div class="mt-1.5 flex items-center gap-2 text-xs text-ink-muted">
              <Mail class="size-3.5" aria-hidden="true" />
              {{ order.customer.email }}
            </div>
          </section>

          <section class="rounded-3xl border border-line bg-cream p-5 sm:p-6">
            <h2 class="text-sm font-semibold text-ink">{{ t('accountOrderDetail.payment') }}</h2>
            <div class="mt-3 flex items-center gap-2 text-xs text-ink-muted">
              <CreditCard class="size-3.5" aria-hidden="true" />
              {{ labels.paymentMethod(order.paymentMethod) }}
            </div>
            <p class="mt-1.5 text-[11px] text-ink-muted">
              {{ labels.paymentStatus(order.paymentStatus) }} · mock transaction
            </p>
            <p
              v-if="order.notes"
              class="mt-4 rounded-2xl bg-paper px-3 py-2 text-[11px] leading-relaxed text-ink-muted"
            >
              “{{ order.notes }}”
            </p>
          </section>

          <div class="rounded-3xl bg-ink p-5 text-paper">
            <p class="text-sm font-semibold">{{ t('accountOrderDetail.needHelp') }}</p>
            <p class="mt-1 text-[11px] leading-relaxed text-paper/60">
              {{ t('accountOrderDetail.helpBody') }}
            </p>
            <a :href="`mailto:${SUPPORT_EMAIL}`" class="mt-3 inline-block">
              <Button variant="lime" size="sm">{{ t('accountOrderDetail.contact') }}</Button>
            </a>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
