/** 购物车抽屉组件。 */
<script setup lang="ts">
import { ArrowRight, ShoppingBag, Trash2, Truck } from 'lucide-vue-next'
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'

import { Button } from '@/components/ui/button'
import EmptyState from '@/components/ui/EmptyState.vue'
import QuantityStepper from '@/components/ui/QuantityStepper.vue'
import SideSheet from '@/components/ui/SideSheet.vue'
import { useCartStore } from '@/stores/cart'
import { useUiStore } from '@/stores/ui'
import { formatMoney } from '@/utils/money'

const cart = useCartStore()
const ui = useUiStore()
const router = useRouter()
const { t } = useI18n()
const { cartOpen } = storeToRefs(ui)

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
 * 跳转至结算页面。
 */
function checkout(): void {
  cartOpen.value = false
  void router.push('/checkout')
}

/**
 * 跳转至购物袋。
 */
function viewBag(): void {
  cartOpen.value = false
  void router.push('/cart')
}
</script>

<template>
  <SideSheet
    v-model:open="cartOpen"
    :title="t('cartDrawer.title')"
    :description="`${cart.totalQuantity} ${cart.totalQuantity === 1 ? t('common.item') : t('common.items')}`"
  >
    <div v-if="cart.isEmpty" class="px-4 py-8">
      <EmptyState :title="t('cartDrawer.emptyTitle')" :description="t('cartDrawer.emptyBody')">
        <template #icon>
          <ShoppingBag class="size-7" aria-hidden="true" />
        </template>
        <template #action>
          <Button variant="dark" @click="viewBag">{{ t('cartDrawer.continueShopping') }}</Button>
        </template>
      </EmptyState>
    </div>

    <div v-else class="px-5 py-5">
      <div class="mb-5 rounded-2xl bg-paper-deep px-4 py-3">
        <div class="flex items-center gap-2 text-[11px] font-semibold text-ink-soft">
          <Truck class="size-3.5 text-brand-500" aria-hidden="true" />
          <span v-if="remainingForFreeShipping > 0">
            {{
              t('cartDrawer.awayFromFreeShipping', {
                amount: formatMoney(remainingForFreeShipping, cart.totals.currency),
              })
            }}
          </span>
          <span v-else>{{ t('cartDrawer.unlockedFreeShipping') }}</span>
        </div>
        <div class="mt-2.5 h-1.5 overflow-hidden rounded-full bg-ink/10">
          <div
            class="h-full rounded-full bg-brand-500 transition-all"
            :style="{ width: `${progress}%` }"
          />
        </div>
      </div>

      <ul class="space-y-5">
        <li v-for="item in cart.items" :key="item.id" class="flex gap-3.5">
          <RouterLink
            :to="`/products/${item.productSlug}`"
            class="shrink-0"
            @click="cartOpen = false"
          >
            <img
              :src="item.imageUrl"
              :alt="item.productName"
              class="size-20 rounded-2xl border border-line bg-[#efe9df] object-cover"
            />
          </RouterLink>
          <div class="min-w-0 flex-1">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <p class="truncate text-sm font-semibold text-ink">
                  {{ item.productName }}
                </p>
                <p class="mt-0.5 truncate text-[11px] text-ink-muted">
                  {{ item.options.map((option) => option.valueLabel).join(' · ') }}
                </p>
                <p v-if="item.design" class="mt-0.5 text-[11px] font-medium text-brand-600">
                  {{ t('cartDrawer.customDesign') }} ·
                  {{ item.stageCount }}
                  {{ item.stageCount === 1 ? t('common.stage') : t('common.stages') }}
                </p>
              </div>
              <button
                type="button"
                class="grid size-7 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-ink/5 hover:text-red-600"
                :aria-label="t('cartDrawer.removeItem')"
                @click="cart.removeItem(item.id)"
              >
                <Trash2 class="size-3.5" aria-hidden="true" />
              </button>
            </div>
            <div class="mt-2 flex items-center justify-between">
              <QuantityStepper
                :model-value="item.quantity"
                compact
                @update:model-value="cart.updateQuantity(item.id, $event)"
              />
              <span class="text-sm font-semibold text-ink">
                {{ formatMoney(item.pricing.unitPrice * item.quantity, item.currency) }}
              </span>
            </div>
          </div>
        </li>
      </ul>
    </div>

    <template #footer>
      <div class="space-y-3">
        <div class="flex items-center justify-between text-sm">
          <span class="text-ink-muted">{{ t('common.subtotal') }}</span>
          <span class="font-semibold text-ink">{{
            formatMoney(cart.totals.subtotal, cart.totals.currency)
          }}</span>
        </div>
        <p class="text-[11px] text-ink-muted">{{ t('cartDrawer.shippingTaxesAtCheckout') }}</p>
        <Button block size="lg" :disabled="cart.isEmpty" @click="checkout">
          {{ t('cartDrawer.checkout') }}
          <ArrowRight class="size-4" aria-hidden="true" />
        </Button>
        <Button block variant="ghost" size="sm" :disabled="cart.isEmpty" @click="viewBag">
          {{ t('cartDrawer.viewFullBag') }}
        </Button>
      </div>
    </template>
  </SideSheet>
</template>
