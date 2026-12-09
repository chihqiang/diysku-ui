/** 购物车页面。 */
<script setup lang="ts">
import { ArrowRight, ChevronLeft, Tag, Trash2, Truck, X } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import Badge from '@/components/ui/Badge.vue'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/ui/EmptyState.vue'
import Input from '@/components/ui/Input.vue'
import Price from '@/components/ui/Price.vue'
import QuantityStepper from '@/components/ui/QuantityStepper.vue'
import { useCartStore } from '@/stores/cart'
import { formatMoney } from '@/utils/money'
import { useLabels } from '@/composables/useLabels'

const cart = useCartStore()
const { t } = useI18n()
const labels = useLabels()
const couponInput = ref('')

/** 距离免运费还差的金额。 */
const remainingForFreeShipping = computed(() => {
  const threshold = cart.settings.freeShippingThreshold
  if (!Number.isFinite(threshold)) return 0
  return Math.max(0, threshold - (cart.subtotal - cart.totals.discount))
})

/** 免运费进度百分比。 */
const progress = computed(() => {
  const threshold = cart.settings.freeShippingThreshold
  if (!Number.isFinite(threshold) || threshold <= 0) return 100
  return Math.min(100, ((cart.subtotal - cart.totals.discount) / threshold) * 100)
})

/**
 * 应用输入的优惠码并刷新金额。
 */
function applyCoupon(): void {
  if (!couponInput.value.trim()) return
  const applied = cart.applyCoupon(couponInput.value)
  if (applied) {
    toast.success(t('toast.couponApplied'), { description: cart.coupon?.description })
    couponInput.value = ''
  } else {
    toast.error(cart.couponError)
  }
}

/**
 * 移除已应用的优惠码。
 */
function removeCoupon(): void {
  cart.removeCoupon()
  toast.success(t('toast.couponRemoved'))
}
</script>

<template>
  <div class="page-shell py-10 lg:py-14">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">{{ t('cart.eyebrow') }}</p>
        <h1
          class="mt-3 font-display text-4xl leading-[1.02] font-semibold tracking-tight sm:text-5xl"
        >
          {{ t('cart.title') }}
        </h1>
      </div>
      <RouterLink
        to="/products"
        class="inline-flex items-center gap-1.5 text-sm font-semibold text-ink"
      >
        <ChevronLeft class="size-4" aria-hidden="true" />
        {{ t('cart.continueShopping') }}
      </RouterLink>
    </div>

    <EmptyState
      v-if="cart.isEmpty"
      class="mt-14 rounded-[2rem] border border-line bg-cream"
      :title="t('cart.emptyTitle')"
      :description="t('cart.emptyBody')"
    >
      <template #action>
        <RouterLink to="/products"
          ><Button size="lg">{{ t('cart.browseCollection') }}</Button></RouterLink
        >
      </template>
    </EmptyState>

    <div v-else class="mt-8 grid gap-8 lg:grid-cols-[1.6fr_1fr] lg:gap-12">
      <div>
        <div class="mb-4 rounded-2xl bg-paper-deep px-4 py-3.5">
          <div class="flex items-center gap-2 text-xs font-semibold text-ink-soft">
            <Truck class="size-4 text-brand-500" aria-hidden="true" />
            <span v-if="remainingForFreeShipping > 0">
              {{
                t('cart.freeShippingAdd', {
                  amount: formatMoney(remainingForFreeShipping, cart.totals.currency),
                })
              }}
            </span>
            <span v-else>{{ t('cart.freeShippingUnlocked') }}</span>
          </div>
          <div class="mt-2.5 h-1.5 overflow-hidden rounded-full bg-ink/10">
            <div
              class="h-full rounded-full bg-brand-500 transition-all"
              :style="{ width: `${progress}%` }"
            />
          </div>
        </div>

        <ul class="divide-y divide-line border-y border-line">
          <li v-for="item in cart.items" :key="item.id" class="flex gap-4 py-5 sm:gap-6">
            <RouterLink :to="`/products/${item.productSlug}`" class="shrink-0">
              <img
                :src="item.imageUrl"
                :alt="item.productName"
                class="size-24 rounded-2xl border border-line bg-[#efe9df] object-cover sm:size-28"
              />
            </RouterLink>

            <div class="flex min-w-0 flex-1 flex-col justify-between gap-3">
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <RouterLink
                    :to="`/products/${item.productSlug}`"
                    class="text-sm font-semibold text-ink hover:text-brand-600 sm:text-base"
                  >
                    {{ item.productName }}
                  </RouterLink>
                  <p class="mt-1 text-[11px] text-ink-muted">
                    {{
                      item.options
                        .map(
                          (option) =>
                            `${labels.optionName(option.optionName)}: ${option.valueLabel}`,
                        )
                        .join(' · ')
                    }}
                  </p>
                  <p
                    v-if="item.printingNames?.length || item.printingName"
                    class="mt-0.5 text-[11px] text-ink-muted"
                  >
                    {{
                      (item.printingNames?.length ? item.printingNames : [item.printingName ?? ''])
                        .map((name) => name)
                        .join(' · ')
                    }}
                  </p>
                  <div v-if="item.design" class="mt-2 flex items-center gap-2">
                    <Badge tone="brand">
                      {{ t('cart.customDesign') }} · {{ item.stageCount }}
                      {{ item.stageCount === 1 ? t('common.stage') : t('common.stages') }}
                    </Badge>
                    <RouterLink
                      :to="{
                        name: 'studio',
                        params: { slug: item.productSlug },
                        query: { design: item.design.id },
                      }"
                      class="text-[11px] font-semibold text-ink underline underline-offset-2"
                    >
                      {{ t('cart.editDesign') }}
                    </RouterLink>
                  </div>
                </div>
                <button
                  type="button"
                  class="grid size-8 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-ink/5 hover:text-red-600"
                  :aria-label="t('cart.removeItem')"
                  @click="cart.removeItem(item.id)"
                >
                  <Trash2 class="size-4" aria-hidden="true" />
                </button>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-3">
                <QuantityStepper
                  :model-value="item.quantity"
                  @update:model-value="cart.updateQuantity(item.id, $event)"
                />
                <div class="text-right">
                  <p class="text-sm font-semibold text-ink sm:text-base">
                    {{ formatMoney(item.pricing.unitPrice * item.quantity, item.currency) }}
                  </p>
                  <p v-if="item.quantity > 1" class="text-[10px] text-ink-muted">
                    {{ formatMoney(item.pricing.unitPrice, item.currency) }} {{ t('common.each') }}
                  </p>
                </div>
              </div>
            </div>
          </li>
        </ul>

        <div
          class="mt-6 flex flex-col gap-3 rounded-2xl border border-line bg-cream p-4 sm:flex-row sm:items-center"
        >
          <div class="flex items-center gap-2 text-xs font-semibold text-ink">
            <Tag class="size-4 text-brand-500" aria-hidden="true" />
            {{ t('cart.haveCode') }}
          </div>
          <div class="flex flex-1 gap-2">
            <Input
              v-model="couponInput"
              :placeholder="t('cart.couponPlaceholder')"
              class="h-10 flex-1"
              @keyup.enter="applyCoupon"
            />
            <Button variant="dark" size="sm" class="h-10" @click="applyCoupon">{{
              t('common.apply')
            }}</Button>
          </div>
        </div>

        <div
          v-if="cart.coupon"
          class="mt-3 flex items-center justify-between rounded-2xl bg-lime/40 px-4 py-3"
        >
          <div class="text-xs">
            <span class="font-bold text-ink">{{ cart.coupon.code }}</span>
            <span class="ml-2 text-ink/60">{{ cart.coupon.description }}</span>
          </div>
          <button
            type="button"
            class="grid size-6 place-items-center rounded-full text-ink/60 hover:bg-ink/10 hover:text-ink"
            :aria-label="t('cart.removeCoupon')"
            @click="removeCoupon"
          >
            <X class="size-3.5" aria-hidden="true" />
          </button>
        </div>

        <p class="mt-4 text-[11px] text-ink-muted">
          {{ t('cart.couponHint', { code: 'WELCOME10' }) }}
        </p>
      </div>

      <!-- 汇总 -->
      <aside class="lg:sticky lg:top-24 lg:self-start">
        <div class="rounded-[2rem] border border-line bg-cream p-6">
          <h2 class="font-display text-2xl font-semibold text-ink">{{ t('cart.orderSummary') }}</h2>

          <dl class="mt-6 space-y-3 text-sm">
            <div class="flex items-center justify-between">
              <dt class="text-ink-muted">
                {{ t('cart.subtotalItems', { count: cart.totalQuantity }) }}
              </dt>
              <dd class="font-semibold text-ink">
                {{ formatMoney(cart.totals.subtotal, cart.totals.currency) }}
              </dd>
            </div>
            <div
              v-if="cart.totals.discount > 0"
              class="flex items-center justify-between text-brand-600"
            >
              <dt>{{ t('common.discount') }}</dt>
              <dd class="font-semibold">
                −{{ formatMoney(cart.totals.discount, cart.totals.currency) }}
              </dd>
            </div>
            <div class="flex items-center justify-between">
              <dt class="text-ink-muted">{{ t('common.shipping') }}</dt>
              <dd class="font-semibold text-ink">
                {{
                  cart.totals.shipping === 0
                    ? t('common.free')
                    : formatMoney(cart.totals.shipping, cart.totals.currency)
                }}
              </dd>
            </div>
            <div class="flex items-center justify-between">
              <dt class="text-ink-muted">{{ t('common.tax') }}</dt>
              <dd class="font-semibold text-ink">
                {{ formatMoney(cart.totals.tax, cart.totals.currency) }}
              </dd>
            </div>
          </dl>

          <div class="my-5 h-px bg-line" />

          <div class="flex items-end justify-between">
            <span class="text-sm font-semibold text-ink">{{ t('common.total') }}</span>
            <Price :amount="cart.totals.total" :currency="cart.totals.currency" size="lg" />
          </div>
          <p class="mt-1 text-right text-[10px] text-ink-muted">
            {{ cart.totals.currency }} · {{ t('cart.demoCheckout') }}
          </p>

          <RouterLink to="/checkout" class="mt-6 block">
            <Button size="lg" block>
              {{ t('common.checkout') }}
              <ArrowRight class="size-4" aria-hidden="true" />
            </Button>
          </RouterLink>

          <div class="mt-5 space-y-2 text-[11px] text-ink-muted">
            <p class="flex items-center gap-2">
              <Truck class="size-3.5 text-ink" /> {{ t('cart.shipsIn') }}
            </p>
            <p class="flex items-center gap-2">
              <Tag class="size-3.5 text-ink" /> {{ t('cart.secureMock') }}
            </p>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>
