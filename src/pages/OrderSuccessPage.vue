/** 下单成功页面。 */
<script setup lang="ts">
import { useQuery } from '@tanstack/vue-query'
import { addDays } from 'date-fns'
import { ArrowRight, Check, Mail, MapPin, Package, Truck } from 'lucide-vue-next'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'

import Badge from '@/components/ui/Badge.vue'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/ui/EmptyState.vue'
import Spinner from '@/components/ui/Spinner.vue'
import { getOrder } from '@/services/order.service'
import { ShippingMethod } from '@/types'
import { useLabels } from '@/composables/useLabels'
import { formatDate } from '@/utils/date'
import { formatMoney } from '@/utils/money'

const route = useRoute()
const { t } = useI18n()
const labels = useLabels()

/** 订单编号。 */
const number = computed(() => String(route.params.number ?? ''))

const { data: order, isPending } = useQuery({
  queryKey: computed(() => ['order-success', number.value]),
  queryFn: () => getOrder(number.value),
  enabled: computed(() => Boolean(number.value)),
})

/** 订单预计送达日期。 */
const estimatedDelivery = computed(() => {
  if (!order.value) return ''
  const days = order.value.shippingMethod === ShippingMethod.Express ? 3 : 7
  return formatDate(addDays(new Date(order.value.createdAt), days), 'EEEE, MMM d')
})
</script>

<template>
  <div class="page-shell py-12 lg:py-20">
    <div v-if="isPending" class="flex justify-center py-24">
      <Spinner size="lg" />
    </div>

    <EmptyState
      v-else-if="!order"
      class="mt-8"
      :title="t('success.notFoundTitle')"
      :description="t('success.notFoundBody')"
    >
      <template #action>
        <RouterLink to="/products"
          ><Button>{{ t('success.backToShop') }}</Button></RouterLink
        >
      </template>
    </EmptyState>

    <template v-else>
      <div class="mx-auto max-w-3xl text-center">
        <div class="relative mx-auto grid size-20 place-items-center">
          <span class="absolute inset-0 animate-ping rounded-full bg-lime/50" aria-hidden="true" />
          <span class="relative grid size-20 place-items-center rounded-full bg-lime">
            <Check class="size-9 text-ink" aria-hidden="true" />
          </span>
        </div>
        <Badge tone="success" class="mt-6">{{ t('success.confirmed') }}</Badge>
        <h1
          class="mt-4 font-display text-4xl leading-[1.02] font-semibold tracking-tight sm:text-6xl"
        >
          {{ t('success.title') }}
        </h1>
        <p class="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-ink-muted">
          {{
            t('success.thanks', {
              name: order.customer.firstName,
              number: order.number,
              email: order.customer.email,
            })
          }}
        </p>
      </div>

      <div class="mx-auto mt-10 grid max-w-5xl gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div class="rounded-[2rem] border border-line bg-cream p-6 sm:p-8">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p class="eyebrow">{{ t('success.yourOrder') }}</p>
              <p class="mt-1 font-display text-2xl font-semibold text-ink">{{ order.number }}</p>
            </div>
            <Badge tone="brand">{{ labels.orderStatus(order.status) }}</Badge>
          </div>

          <ul class="mt-6 divide-y divide-line">
            <li v-for="item in order.items" :key="item.id" class="flex gap-4 py-4">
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
                  {{ item.options.map((option) => option.valueLabel).join(' · ') }}
                  · Qty
                  {{ item.quantity }}
                </p>
                <p v-if="item.design" class="mt-0.5 text-[11px] font-medium text-brand-600">
                  {{ t('success.customDesign') }} ·
                  {{ t('success.stages', { count: item.design.stageCount }) }}
                </p>
              </div>
              <span class="text-sm font-semibold text-ink">{{
                formatMoney(item.lineTotal, order.currency)
              }}</span>
            </li>
          </ul>

          <dl class="mt-2 space-y-2.5 border-t border-line pt-4 text-xs">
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
            <div class="flex justify-between border-t border-line pt-3">
              <dt class="text-sm font-semibold text-ink">{{ t('common.total') }}</dt>
              <dd class="font-display text-xl font-semibold text-ink">
                {{ formatMoney(order.total, order.currency) }}
              </dd>
            </div>
          </dl>
        </div>

        <div class="space-y-4">
          <div class="rounded-[2rem] border border-line bg-cream p-6">
            <div class="flex items-center gap-2 text-sm font-semibold text-ink">
              <Truck class="size-4 text-brand-500" aria-hidden="true" />
              {{ t('success.estimatedDelivery') }}
            </div>
            <p class="mt-2 font-display text-2xl font-semibold text-ink">{{ estimatedDelivery }}</p>
            <p class="mt-1 text-[11px] text-ink-muted">
              {{ t('success.printedIn') }}
            </p>
            <div class="mt-5 space-y-3 border-t border-line pt-4 text-xs">
              <div class="flex items-start gap-2.5">
                <MapPin class="mt-0.5 size-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
                <span class="text-ink-muted">
                  {{ order.shippingAddress.line1 }}<br />
                  <template v-if="order.shippingAddress.line2"
                    >{{ order.shippingAddress.line2 }}<br
                  /></template>
                  {{ order.shippingAddress.city }}, {{ order.shippingAddress.region }}
                  {{ order.shippingAddress.postalCode }}<br />
                  {{ order.shippingAddress.countryCode }}
                </span>
              </div>
              <div class="flex items-center gap-2.5">
                <Mail class="size-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
                <span class="text-ink-muted">{{
                  t('success.demoPayment', { method: labels.paymentMethod(order.paymentMethod) })
                }}</span>
              </div>
            </div>
          </div>

          <div class="rounded-[2rem] bg-ink p-6 text-paper">
            <p class="eyebrow text-paper/50">{{ t('success.nextUp') }}</p>
            <p class="mt-2 font-display text-2xl leading-tight font-semibold">
              {{ t('success.keepMaking') }}
            </p>
            <p class="mt-2 text-xs leading-relaxed text-paper/60">
              {{ t('success.savedBody') }}
            </p>
            <RouterLink to="/products" class="mt-5 block">
              <Button variant="lime" block>
                {{ t('success.continueShopping') }}
                <ArrowRight class="size-4" aria-hidden="true" />
              </Button>
            </RouterLink>
          </div>

          <RouterLink :to="`/account/orders/${order.number}`">
            <Button variant="outline" block>
              <Package class="size-4" aria-hidden="true" />
              {{ t('success.viewOrder') }}
            </Button>
          </RouterLink>
        </div>
      </div>
    </template>
  </div>
</template>
