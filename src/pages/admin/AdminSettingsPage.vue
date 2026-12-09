/** 后台设置页面。 */
<script setup lang="ts">
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { AlertTriangle, RefreshCcw, Save } from 'lucide-vue-next'
import { reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import {
  DEMO_ADMIN_EMAIL,
  DEMO_ADMIN_PASSWORD,
  DEMO_CUSTOMER_EMAIL,
  DEMO_CUSTOMER_PASSWORD,
} from '@/constants/app'
import Badge from '@/components/ui/Badge.vue'
import { Button } from '@/components/ui/button'
import Input from '@/components/ui/Input.vue'
import Label from '@/components/ui/Label.vue'
import Modal from '@/components/ui/Modal.vue'
import Skeleton from '@/components/ui/Skeleton.vue'
import Textarea from '@/components/ui/Textarea.vue'
import { getSettings, resetDemoData, updateSettings } from '@/services/catalog.service'
import { useShopStore } from '@/stores/shop'
import { Currency, type ShopSettings } from '@/types'
import { formatMoney, parseMoneyInput } from '@/utils/money'
import { useLabels } from '@/composables/useLabels'

const queryClient = useQueryClient()
const shop = useShopStore()
const { t } = useI18n()
const labels = useLabels()
const resetOpen = ref(false)

const form = reactive({
  shopName: '',
  tagline: '',
  description: '',
  supportEmail: '',
  phone: '',
  announcement: '',
  freeShippingThreshold: '120.00',
  taxRate: '8',
})

const { data: settings, isPending } = useQuery({
  queryKey: ['admin-settings'],
  queryFn: getSettings,
})

/**
 * 店铺设置加载后回填设置表单。
 */
watch(
  settings,
  (value) => {
    if (!value) return
    form.shopName = value.shopName
    form.tagline = value.tagline
    form.description = value.description
    form.supportEmail = value.supportEmail
    form.phone = value.phone
    form.announcement = value.announcement
    form.freeShippingThreshold = (value.freeShippingThreshold / 100).toFixed(2)
    form.taxRate = String(value.taxRate * 100)
  },
  { immediate: true },
)

const saveMutation = useMutation({
  mutationFn: async () => {
    const patch: Partial<ShopSettings> = {
      shopName: form.shopName.trim(),
      tagline: form.tagline.trim(),
      description: form.description.trim(),
      supportEmail: form.supportEmail.trim(),
      phone: form.phone.trim(),
      announcement: form.announcement.trim(),
      freeShippingThreshold: parseMoneyInput(form.freeShippingThreshold),
      taxRate: Number(form.taxRate) / 100,
    }
    return updateSettings(patch)
  },
  onSuccess: async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] }),
      queryClient.invalidateQueries({ queryKey: ['home-categories'] }),
    ])
    await shop.load(true)
    toast.success(t('admin.settingsSaved'))
  },
  onError: () => toast.error(t('admin.settingsError')),
})

/**
 * 重置演示数据并刷新页面数据。
 */
async function resetDatabase(): Promise<void> {
  await resetDemoData()
  queryClient.clear()
  await shop.load(true)
  resetOpen.value = false
  toast.success(t('admin.dataRestored'), {
    description: t('admin.dataRestoredBody'),
  })
  window.location.reload()
}
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">{{ t('admin.configuration') }}</p>
        <h2 class="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          {{ t('admin.settings') }}
        </h2>
        <p class="mt-1.5 text-xs text-ink-muted">
          {{ t('admin.settingsIntro') }}
        </p>
      </div>
      <Button size="sm" :loading="saveMutation.isPending.value" @click="saveMutation.mutate()">
        <Save class="size-4" aria-hidden="true" />
        {{ t('admin.saveSettings') }}
      </Button>
    </div>

    <div v-if="isPending" class="space-y-4">
      <Skeleton class="h-64 rounded-2xl" />
      <Skeleton class="h-48 rounded-2xl" />
    </div>

    <template v-else>
      <div class="grid gap-4 xl:grid-cols-[1.3fr_0.7fr]">
        <section class="space-y-4 rounded-2xl border border-line bg-cream p-5 sm:p-6">
          <h3 class="font-display text-xl font-semibold text-ink">{{ t('admin.shopIdentity') }}</h3>
          <div class="grid gap-4 sm:grid-cols-2">
            <div class="space-y-1.5 sm:col-span-2">
              <Label for="shop-name">{{ t('admin.shopName') }}</Label>
              <Input id="shop-name" v-model="form.shopName" />
            </div>
            <div class="space-y-1.5 sm:col-span-2">
              <Label for="shop-tagline">{{ t('admin.taglineLabel') }}</Label>
              <Input id="shop-tagline" v-model="form.tagline" />
            </div>
            <div class="space-y-1.5 sm:col-span-2">
              <Label for="shop-description">{{ t('admin.descriptionLabel') }}</Label>
              <Textarea id="shop-description" v-model="form.description" :rows="3" />
            </div>
            <div class="space-y-1.5">
              <Label for="shop-email">{{ t('admin.supportEmail') }}</Label>
              <Input id="shop-email" v-model="form.supportEmail" type="email" />
            </div>
            <div class="space-y-1.5">
              <Label for="shop-phone">{{ t('admin.phone') }}</Label>
              <Input id="shop-phone" v-model="form.phone" />
            </div>
            <div class="space-y-1.5 sm:col-span-2">
              <Label for="shop-announcement">{{ t('admin.announcement') }}</Label>
              <Input id="shop-announcement" v-model="form.announcement" />
            </div>
          </div>
        </section>

        <section class="space-y-4 rounded-2xl border border-line bg-cream p-5 sm:p-6">
          <h3 class="font-display text-xl font-semibold text-ink">{{ t('admin.commerce') }}</h3>
          <div class="space-y-1.5">
            <Label for="free-shipping">{{ t('admin.freeShipping') }}</Label>
            <Input id="free-shipping" v-model="form.freeShippingThreshold" inputmode="decimal" />
            <p class="text-[10px] text-ink-muted">{{ t('admin.freeShippingHint') }}</p>
          </div>
          <div class="space-y-1.5">
            <Label for="tax-rate">{{ t('admin.taxRate') }}</Label>
            <Input id="tax-rate" v-model="form.taxRate" inputmode="decimal" />
          </div>
          <div class="rounded-xl bg-paper p-3">
            <p class="text-[10px] font-bold tracking-[0.1em] text-ink-muted uppercase">
              {{ t('admin.currency') }}
            </p>
            <p class="mt-1 text-sm font-semibold text-ink">{{ t('admin.currencyValue') }}</p>
            <p class="mt-1 text-[10px] text-ink-muted">
              {{ t('admin.currencyHint') }}
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <Badge tone="outline">{{
              t('admin.shippingRates', { count: settings?.shippingRates.length ?? 0 })
            }}</Badge>
            <Badge tone="lime">{{ t('admin.mockCheckout') }}</Badge>
          </div>
        </section>
      </div>

      <section class="rounded-2xl border border-line bg-cream p-5 sm:p-6">
        <h3 class="font-display text-xl font-semibold text-ink">{{ t('admin.rates') }}</h3>
        <div class="mt-4 overflow-x-auto">
          <table class="w-full min-w-[540px] text-left text-xs">
            <thead class="text-[9px] tracking-[0.1em] text-ink-muted uppercase">
              <tr>
                <th class="pb-2 font-semibold">{{ t('admin.method') }}</th>
                <th class="pb-2 font-semibold">{{ t('admin.descriptionLabel') }}</th>
                <th class="pb-2 font-semibold">{{ t('admin.estimate') }}</th>
                <th class="pb-2 text-right font-semibold">{{ t('admin.price') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="rate in settings?.shippingRates ?? []"
                :key="rate.method"
                class="border-t border-line/70"
              >
                <td class="py-2.5 font-semibold text-ink">
                  {{ labels.shippingMethod(rate.method) }}
                </td>
                <td class="py-2.5 text-ink-muted">{{ labels.shippingDescription(rate.method) }}</td>
                <td class="py-2.5 text-ink-muted">{{ labels.shippingEstimate(rate.method) }}</td>
                <td class="py-2.5 text-right font-semibold text-ink">
                  {{ rate.price === 0 ? t('common.free') : formatMoney(rate.price, Currency.USD) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="rounded-2xl border border-red-200 bg-red-50/60 p-5 sm:p-6">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div class="flex items-start gap-3">
            <span class="grid size-9 shrink-0 place-items-center rounded-full bg-red-100">
              <AlertTriangle class="size-4 text-red-600" aria-hidden="true" />
            </span>
            <div>
              <h3 class="text-sm font-semibold text-ink">{{ t('admin.resetData') }}</h3>
              <p class="mt-1 max-w-xl text-[11px] leading-relaxed text-ink-muted">
                {{ t('admin.resetBody') }}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            class="border-red-200 text-red-700 hover:bg-red-100"
            @click="resetOpen = true"
          >
            <RefreshCcw class="size-3.5" aria-hidden="true" />
            {{ t('admin.resetButton') }}
          </Button>
        </div>
      </section>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class="rounded-2xl border border-line bg-paper p-5">
          <p class="text-[10px] font-bold tracking-[0.14em] text-ink-muted uppercase">
            {{ t('admin.demoCustomer') }}
          </p>
          <p class="mt-2 text-sm font-semibold text-ink">{{ DEMO_CUSTOMER_EMAIL }}</p>
          <p class="text-[11px] text-ink-muted">
            {{ t('admin.passwordValue', { password: DEMO_CUSTOMER_PASSWORD }) }}
          </p>
        </div>
        <div class="rounded-2xl border border-line bg-paper p-5">
          <p class="text-[10px] font-bold tracking-[0.14em] text-ink-muted uppercase">
            {{ t('admin.demoAdmin') }}
          </p>
          <p class="mt-2 text-sm font-semibold text-ink">{{ DEMO_ADMIN_EMAIL }}</p>
          <p class="text-[11px] text-ink-muted">
            {{ t('admin.passwordValue', { password: DEMO_ADMIN_PASSWORD }) }}
          </p>
        </div>
      </div>
    </template>

    <Modal
      v-model:open="resetOpen"
      :title="t('admin.resetTitle')"
      :description="t('admin.resetDesc')"
    >
      <div class="flex justify-end gap-2">
        <Button variant="ghost" @click="resetOpen = false">{{ t('common.cancel') }}</Button>
        <Button class="!bg-red-600 hover:!bg-red-700" @click="resetDatabase">{{
          t('admin.resetEverything')
        }}</Button>
      </div>
    </Modal>
  </div>
</template>
