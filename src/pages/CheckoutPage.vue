/** 结算页面。 */
<script setup lang="ts">
import { ArrowRight, CreditCard, Lock, Package, ShieldCheck, Truck, Wallet } from 'lucide-vue-next'
import { computed, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'
import { z } from 'zod'

import Badge from '@/components/ui/Badge.vue'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/ui/EmptyState.vue'
import Input from '@/components/ui/Input.vue'
import Label from '@/components/ui/Label.vue'
import Select from '@/components/ui/Select.vue'
import Textarea from '@/components/ui/Textarea.vue'
import { countries } from '@/constants/shop'
import { placeOrder } from '@/services/order.service'
import { useAuthStore } from '@/stores/auth'
import { useCartStore } from '@/stores/cart'
import { useShopStore } from '@/stores/shop'
import { PaymentMethod, ShippingMethod } from '@/types'
import { formatMoney } from '@/utils/money'
import { fieldErrors } from '@/utils/validation'
import { useLabels } from '@/composables/useLabels'

const cart = useCartStore()
const shop = useShopStore()
const auth = useAuthStore()
const router = useRouter()
const { t, locale } = useI18n()
const labels = useLabels()

const errors = ref<Record<string, string>>({})
const submitting = ref(false)

const form = reactive({
  email: auth.user?.email ?? '',
  firstName: auth.user?.defaultAddress?.firstName ?? auth.user?.name.split(' ')[0] ?? '',
  lastName:
    auth.user?.defaultAddress?.lastName ?? auth.user?.name.split(' ').slice(1).join(' ') ?? '',
  phone: auth.user?.phone ?? '',
  line1: auth.user?.defaultAddress?.line1 ?? '',
  line2: auth.user?.defaultAddress?.line2 ?? '',
  city: auth.user?.defaultAddress?.city ?? '',
  region: auth.user?.defaultAddress?.region ?? '',
  postalCode: auth.user?.defaultAddress?.postalCode ?? '',
  countryCode: auth.user?.defaultAddress?.countryCode ?? 'US',
  shippingMethod: cart.shippingMethod,
  paymentMethod: PaymentMethod.Card,
  notes: '',
  cardNumber: '',
  cardExpiry: '',
  cardCvc: '',
})

/** 表单字段的校验规则集合。 */
const schema = computed(() =>
  z
    .object({
      email: z.string().trim().email(t('validation.email')),
      firstName: z.string().trim().min(1, t('validation.firstName')),
      lastName: z.string().trim().min(1, t('validation.lastName')),
      phone: z.string().trim().min(4, t('validation.phone')),
      line1: z.string().trim().min(3, t('validation.street')),
      line2: z.string(),
      city: z.string().trim().min(2, t('validation.city')),
      region: z.string(),
      postalCode: z.string().trim().min(2, t('validation.postal')),
      countryCode: z.string().min(2, t('validation.country')),
      shippingMethod: z.nativeEnum(ShippingMethod),
      paymentMethod: z.nativeEnum(PaymentMethod),
      notes: z.string(),
      cardNumber: z.string(),
      cardExpiry: z.string(),
      cardCvc: z.string(),
    })
    .superRefine((value, ctx) => {
      if (value.paymentMethod !== PaymentMethod.Card) return
      if (value.cardNumber.replace(/\s/g, '').length < 12) {
        ctx.addIssue({ code: 'custom', path: ['cardNumber'], message: t('validation.cardNumber') })
      }
      if (!/^\d{2}\s?\/\s?\d{2}$/.test(value.cardExpiry)) {
        ctx.addIssue({ code: 'custom', path: ['cardExpiry'], message: t('validation.expiry') })
      }
      if (!/^\d{3,4}$/.test(value.cardCvc)) {
        ctx.addIssue({ code: 'custom', path: ['cardCvc'], message: t('validation.cvc') })
      }
    }),
)

/** 可用的运费方案列表。 */
const shippingRates = computed(() => shop.settings?.shippingRates ?? [])

/** 国家与地区下拉选项。 */
const countryOptions = computed(() => {
  try {
    const display = new Intl.DisplayNames([locale.value], { type: 'region' })
    return countries.map((country) => ({
      ...country,
      label: display.of(country.value) ?? country.label,
    }))
  } catch {
    return countries
  }
})

/** 当前选中的运费方案。 */
const selectedRate = computed(() =>
  shippingRates.value.find((rate) => rate.method === form.shippingMethod),
)

/** 购物车合计金额。 */
const totals = computed(() => cart.totals)

/**
 * 配送方式变化时同步购物车中的运费方案。
 */
watch(
  () => form.shippingMethod,
  (method) => cart.setShippingMethod(method),
)

/**
 * 格式化银行卡号输入。
 */
function formatCardNumber(event: Event): void {
  const input = event.target as HTMLInputElement
  const digits = input.value.replace(/\D/g, '').slice(0, 16)
  form.cardNumber = digits.replace(/(.{4})/g, '$1 ').trim()
}

/**
 * 格式化银行卡有效期输入。
 */
function formatExpiry(event: Event): void {
  const input = event.target as HTMLInputElement
  const digits = input.value.replace(/\D/g, '').slice(0, 4)
  form.cardExpiry = digits.length > 2 ? `${digits.slice(0, 2)} / ${digits.slice(2)}` : digits
}

/**
 * 提交当前表单。
 */
async function submit(): Promise<void> {
  errors.value = {}
  if (cart.isEmpty) {
    toast.error(t('checkout.emptyBag'))
    return
  }

  const parsed = schema.value.safeParse(form)
  if (!parsed.success) {
    errors.value = fieldErrors(parsed.error)
    toast.error(t('checkout.checkHighlighted'))
    document
      .querySelector('[aria-invalid="true"]')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    return
  }

  submitting.value = true
  try {
    const order = await placeOrder(
      {
        userId: auth.user?.id,
        customer: {
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email,
          phone: form.phone,
        },
        shippingAddress: {
          firstName: form.firstName,
          lastName: form.lastName,
          line1: form.line1,
          line2: form.line2,
          city: form.city,
          region: form.region,
          postalCode: form.postalCode,
          countryCode: form.countryCode,
        },
        paymentMethod: form.paymentMethod,
        shippingMethod: form.shippingMethod,
        notes: form.notes,
        couponCode: cart.couponCode,
      },
      cart.items,
      totals.value,
    )

    cart.clear()
    toast.success(t('checkout.orderPlaced'), {
      description: t('checkout.orderPlacedBody', { number: order.number }),
    })
    await router.push(`/checkout/success/${order.number}`)
  } catch {
    toast.error(t('checkout.unablePlace'))
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="page-shell py-10 lg:py-14">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p class="eyebrow">{{ t('checkout.eyebrow') }}</p>
        <h1
          class="mt-3 font-display text-4xl leading-[1.02] font-semibold tracking-tight sm:text-5xl"
        >
          {{ t('checkout.title') }}
        </h1>
      </div>
      <div class="flex items-center gap-2 text-[11px] text-ink-muted">
        <Lock class="size-3.5" aria-hidden="true" />
        {{ t('checkout.demoNotice') }}
      </div>
    </div>

    <EmptyState
      v-if="cart.isEmpty"
      class="mt-12 rounded-[2rem] border border-line bg-cream"
      :title="t('checkout.emptyTitle')"
      :description="t('checkout.emptyBody')"
    >
      <template #action>
        <RouterLink to="/products"
          ><Button size="lg">{{ t('checkout.browseProducts') }}</Button></RouterLink
        >
      </template>
    </EmptyState>

    <template v-else>
      <div class="mt-8 flex items-center gap-2 text-[10px] font-bold tracking-[0.14em] uppercase">
        <span class="flex items-center gap-1.5 text-ink"
          ><span class="grid size-5 place-items-center rounded-full bg-ink text-[9px] text-paper"
            >1</span
          >
          {{ t('checkout.stepContact') }}</span
        >
        <span class="h-px flex-1 bg-line" aria-hidden="true" />
        <span class="flex items-center gap-1.5 text-ink"
          ><span class="grid size-5 place-items-center rounded-full bg-ink text-[9px] text-paper"
            >2</span
          >
          {{ t('checkout.stepDelivery') }}</span
        >
        <span class="h-px flex-1 bg-line" aria-hidden="true" />
        <span class="flex items-center gap-1.5 text-ink"
          ><span class="grid size-5 place-items-center rounded-full bg-ink text-[9px] text-paper"
            >3</span
          >
          {{ t('checkout.stepPayment') }}</span
        >
      </div>

      <form class="mt-8 grid gap-8 lg:grid-cols-[1.45fr_0.85fr] lg:gap-12" @submit.prevent="submit">
        <div class="space-y-8">
          <!-- 联系信息 -->
          <section class="rounded-[2rem] border border-line bg-cream p-5 sm:p-7">
            <div class="flex items-center justify-between">
              <h2 class="font-display text-2xl font-semibold text-ink">
                {{ t('checkout.contact') }}
              </h2>
              <Badge tone="outline">{{ t('checkout.step1') }}</Badge>
            </div>
            <div class="mt-5 grid gap-4 sm:grid-cols-2">
              <div class="space-y-1.5 sm:col-span-2">
                <Label for="email" required>{{ t('checkout.email') }}</Label>
                <Input
                  id="email"
                  v-model="form.email"
                  type="email"
                  autocomplete="email"
                  placeholder="you@example.com"
                  :invalid="Boolean(errors.email)"
                />
                <p v-if="errors.email" class="text-[11px] text-red-600">{{ errors.email }}</p>
              </div>
              <div class="space-y-1.5">
                <Label for="firstName" required>{{ t('checkout.firstName') }}</Label>
                <Input
                  id="firstName"
                  v-model="form.firstName"
                  autocomplete="given-name"
                  :invalid="Boolean(errors.firstName)"
                />
                <p v-if="errors.firstName" class="text-[11px] text-red-600">
                  {{ errors.firstName }}
                </p>
              </div>
              <div class="space-y-1.5">
                <Label for="lastName" required>{{ t('checkout.lastName') }}</Label>
                <Input
                  id="lastName"
                  v-model="form.lastName"
                  autocomplete="family-name"
                  :invalid="Boolean(errors.lastName)"
                />
                <p v-if="errors.lastName" class="text-[11px] text-red-600">{{ errors.lastName }}</p>
              </div>
              <div class="space-y-1.5 sm:col-span-2">
                <Label for="phone" required>{{ t('checkout.phone') }}</Label>
                <Input
                  id="phone"
                  v-model="form.phone"
                  type="tel"
                  autocomplete="tel"
                  placeholder="+1 415 555 0100"
                  :invalid="Boolean(errors.phone)"
                />
                <p v-if="errors.phone" class="text-[11px] text-red-600">{{ errors.phone }}</p>
              </div>
            </div>
          </section>

          <!-- 配送 -->
          <section class="rounded-[2rem] border border-line bg-cream p-5 sm:p-7">
            <div class="flex items-center justify-between">
              <h2 class="font-display text-2xl font-semibold text-ink">
                {{ t('checkout.delivery') }}
              </h2>
              <Badge tone="outline">{{ t('checkout.step2') }}</Badge>
            </div>

            <div class="mt-5 grid gap-4 sm:grid-cols-2">
              <div class="space-y-1.5 sm:col-span-2">
                <Label for="line1" required>{{ t('checkout.street') }}</Label>
                <Input
                  id="line1"
                  v-model="form.line1"
                  autocomplete="address-line1"
                  placeholder="229 Broadway"
                  :invalid="Boolean(errors.line1)"
                />
                <p v-if="errors.line1" class="text-[11px] text-red-600">{{ errors.line1 }}</p>
              </div>
              <div class="space-y-1.5 sm:col-span-2">
                <Label for="line2">{{ t('checkout.line2') }}</Label>
                <Input id="line2" v-model="form.line2" autocomplete="address-line2" />
              </div>
              <div class="space-y-1.5">
                <Label for="city" required>{{ t('checkout.city') }}</Label>
                <Input
                  id="city"
                  v-model="form.city"
                  autocomplete="address-level2"
                  :invalid="Boolean(errors.city)"
                />
                <p v-if="errors.city" class="text-[11px] text-red-600">{{ errors.city }}</p>
              </div>
              <div class="space-y-1.5">
                <Label for="region">{{ t('checkout.region') }}</Label>
                <Input id="region" v-model="form.region" autocomplete="address-level1" />
              </div>
              <div class="space-y-1.5">
                <Label for="postalCode" required>{{ t('checkout.postalCode') }}</Label>
                <Input
                  id="postalCode"
                  v-model="form.postalCode"
                  autocomplete="postal-code"
                  :invalid="Boolean(errors.postalCode)"
                />
                <p v-if="errors.postalCode" class="text-[11px] text-red-600">
                  {{ errors.postalCode }}
                </p>
              </div>
              <div class="space-y-1.5">
                <Label for="country" required>{{ t('checkout.country') }}</Label>
                <Select id="country" v-model="form.countryCode" :options="countryOptions" />
                <p v-if="errors.countryCode" class="text-[11px] text-red-600">
                  {{ errors.countryCode }}
                </p>
              </div>
            </div>

            <div class="mt-6">
              <p class="text-xs font-bold tracking-[0.1em] text-ink uppercase">
                {{ t('checkout.shippingMethod') }}
              </p>
              <div class="mt-3 space-y-2.5">
                <label
                  v-for="rate in shippingRates"
                  :key="rate.method"
                  class="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border p-4 transition-colors"
                  :class="
                    form.shippingMethod === rate.method
                      ? 'border-ink bg-paper'
                      : 'border-line hover:border-ink/25'
                  "
                >
                  <div class="flex items-start gap-3">
                    <input
                      v-model="form.shippingMethod"
                      type="radio"
                      :value="rate.method"
                      class="mt-1 size-4 accent-[#ff4d00]"
                    />
                    <div>
                      <p class="text-sm font-semibold text-ink">
                        {{ labels.shippingMethod(rate.method) }}
                      </p>
                      <p class="text-[11px] text-ink-muted">
                        {{ labels.shippingDescription(rate.method) }} ·
                        {{ labels.shippingEstimate(rate.method) }}
                      </p>
                    </div>
                  </div>
                  <span class="text-sm font-semibold text-ink">
                    {{
                      rate.price === 0 ||
                      totals.subtotal - totals.discount >=
                        (shop.settings?.freeShippingThreshold ?? Infinity)
                        ? t('common.free')
                        : formatMoney(rate.price, totals.currency)
                    }}
                  </span>
                </label>
              </div>
              <p v-if="selectedRate" class="mt-2 text-[11px] text-ink-muted">
                {{
                  t('checkout.estimate', { estimate: labels.shippingEstimate(selectedRate.method) })
                }}
              </p>
            </div>
          </section>

          <!-- 支付 -->
          <section class="rounded-[2rem] border border-line bg-cream p-5 sm:p-7">
            <div class="flex items-center justify-between">
              <h2 class="font-display text-2xl font-semibold text-ink">
                {{ t('checkout.payment') }}
              </h2>
              <Badge tone="outline">{{ t('checkout.step3') }}</Badge>
            </div>

            <div class="mt-5 grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                class="flex items-center gap-3 rounded-2xl border p-4 text-left transition-colors"
                :class="
                  form.paymentMethod === PaymentMethod.Card
                    ? 'border-ink bg-paper'
                    : 'border-line hover:border-ink/25'
                "
                :aria-pressed="form.paymentMethod === PaymentMethod.Card"
                @click="form.paymentMethod = PaymentMethod.Card"
              >
                <CreditCard class="size-5 text-ink" aria-hidden="true" />
                <div>
                  <p class="text-sm font-semibold text-ink">{{ t('checkout.card') }}</p>
                  <p class="text-[11px] text-ink-muted">{{ t('checkout.cardSub') }}</p>
                </div>
              </button>
              <button
                type="button"
                class="flex items-center gap-3 rounded-2xl border p-4 text-left transition-colors"
                :class="
                  form.paymentMethod === PaymentMethod.PayPal
                    ? 'border-ink bg-paper'
                    : 'border-line hover:border-ink/25'
                "
                :aria-pressed="form.paymentMethod === PaymentMethod.PayPal"
                @click="form.paymentMethod = PaymentMethod.PayPal"
              >
                <Wallet class="size-5 text-ink" aria-hidden="true" />
                <div>
                  <p class="text-sm font-semibold text-ink">{{ t('payment.paypal') }}</p>
                  <p class="text-[11px] text-ink-muted">{{ t('checkout.paypalSub') }}</p>
                </div>
              </button>
            </div>

            <div
              v-if="form.paymentMethod === PaymentMethod.Card"
              class="mt-5 grid gap-4 sm:grid-cols-2"
            >
              <div class="space-y-1.5 sm:col-span-2">
                <Label for="cardNumber" required>{{ t('checkout.cardNumber') }}</Label>
                <Input
                  id="cardNumber"
                  :model-value="form.cardNumber"
                  placeholder="4242 4242 4242 4242"
                  inputmode="numeric"
                  autocomplete="cc-number"
                  :invalid="Boolean(errors.cardNumber)"
                  @input="formatCardNumber"
                />
                <p v-if="errors.cardNumber" class="text-[11px] text-red-600">
                  {{ errors.cardNumber }}
                </p>
              </div>
              <div class="space-y-1.5">
                <Label for="cardExpiry" required>{{ t('checkout.expiry') }}</Label>
                <Input
                  id="cardExpiry"
                  :model-value="form.cardExpiry"
                  placeholder="MM / YY"
                  inputmode="numeric"
                  autocomplete="cc-exp"
                  :invalid="Boolean(errors.cardExpiry)"
                  @input="formatExpiry"
                />
                <p v-if="errors.cardExpiry" class="text-[11px] text-red-600">
                  {{ errors.cardExpiry }}
                </p>
              </div>
              <div class="space-y-1.5">
                <Label for="cardCvc" required>{{ t('checkout.cvc') }}</Label>
                <Input
                  id="cardCvc"
                  v-model="form.cardCvc"
                  placeholder="123"
                  inputmode="numeric"
                  autocomplete="cc-csc"
                  maxlength="4"
                  :invalid="Boolean(errors.cardCvc)"
                />
                <p v-if="errors.cardCvc" class="text-[11px] text-red-600">{{ errors.cardCvc }}</p>
              </div>
              <p class="text-[10px] leading-relaxed text-ink-muted sm:col-span-2">
                {{ t('checkout.cardHint') }}
              </p>
            </div>

            <div
              v-else
              class="mt-5 rounded-2xl bg-paper px-4 py-4 text-xs leading-relaxed text-ink-muted"
            >
              {{ t('checkout.paypalHint') }}
            </div>

            <div class="mt-5 space-y-1.5">
              <Label for="notes">{{ t('checkout.notes') }}</Label>
              <Textarea
                id="notes"
                v-model="form.notes"
                :rows="3"
                :placeholder="t('checkout.notesPlaceholder')"
              />
            </div>
          </section>
        </div>

        <!-- 汇总 -->
        <aside class="lg:sticky lg:top-24 lg:self-start">
          <div class="rounded-[2rem] border border-line bg-cream p-5 sm:p-6">
            <h2 class="font-display text-2xl font-semibold text-ink">
              {{ t('checkout.orderSummary') }}
            </h2>

            <ul class="mt-4 max-h-72 space-y-4 overflow-y-auto pr-1">
              <li v-for="item in cart.items" :key="item.id" class="flex gap-3">
                <div class="relative shrink-0">
                  <img
                    :src="item.imageUrl"
                    :alt="item.productName"
                    class="size-14 rounded-xl border border-line bg-[#efe9df] object-cover"
                  />
                  <span
                    class="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-ink text-[9px] font-bold text-paper"
                  >
                    {{ item.quantity }}
                  </span>
                </div>
                <div class="min-w-0 flex-1">
                  <p class="truncate text-xs font-semibold text-ink">
                    {{ item.productName }}
                  </p>
                  <p class="truncate text-[10px] text-ink-muted">
                    {{ item.options.map((option) => option.valueLabel).join(' · ') }}
                  </p>
                  <p v-if="item.design" class="text-[10px] font-medium text-brand-600">
                    {{ t('cart.customDesign') }}
                  </p>
                </div>
                <span class="text-xs font-semibold text-ink">{{
                  formatMoney(item.pricing.unitPrice * item.quantity, item.currency)
                }}</span>
              </li>
            </ul>

            <div class="my-5 h-px bg-line" />

            <dl class="space-y-2.5 text-xs">
              <div class="flex justify-between">
                <dt class="text-ink-muted">{{ t('common.subtotal') }}</dt>
                <dd class="font-semibold text-ink">
                  {{ formatMoney(totals.subtotal, totals.currency) }}
                </dd>
              </div>
              <div v-if="totals.discount" class="flex justify-between text-brand-600">
                <dt>{{ t('common.discount') }}</dt>
                <dd class="font-semibold">−{{ formatMoney(totals.discount, totals.currency) }}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-ink-muted">{{ t('common.shipping') }}</dt>
                <dd class="font-semibold text-ink">
                  {{
                    totals.shipping === 0
                      ? t('common.free')
                      : formatMoney(totals.shipping, totals.currency)
                  }}
                </dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-ink-muted">{{ t('common.tax') }}</dt>
                <dd class="font-semibold text-ink">
                  {{ formatMoney(totals.tax, totals.currency) }}
                </dd>
              </div>
            </dl>

            <div class="my-4 h-px bg-line" />

            <div class="flex items-end justify-between">
              <span class="text-sm font-semibold text-ink">{{ t('common.total') }}</span>
              <span class="font-display text-2xl font-semibold text-ink">{{
                formatMoney(totals.total, totals.currency)
              }}</span>
            </div>

            <Button type="submit" size="lg" block class="mt-6" :loading="submitting">
              {{ t('checkout.placeOrder', { total: formatMoney(totals.total, totals.currency) }) }}
              <ArrowRight v-if="!submitting" class="size-4" aria-hidden="true" />
            </Button>

            <p class="mt-3 flex items-start gap-2 text-[10px] leading-relaxed text-ink-muted">
              <Lock class="mt-0.5 size-3 shrink-0" aria-hidden="true" />
              {{ t('checkout.terms') }}
            </p>

            <div class="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center">
              <div>
                <ShieldCheck class="mx-auto size-4 text-ink" aria-hidden="true" />
                <p class="mt-1 text-[9px] font-semibold text-ink-muted">
                  {{ t('checkout.secure') }}
                </p>
              </div>
              <div>
                <Package class="mx-auto size-4 text-ink" aria-hidden="true" />
                <p class="mt-1 text-[9px] font-semibold text-ink-muted">
                  {{ t('checkout.madeToOrder') }}
                </p>
              </div>
              <div>
                <Truck class="mx-auto size-4 text-ink" aria-hidden="true" />
                <p class="mt-1 text-[9px] font-semibold text-ink-muted">
                  {{ t('checkout.tracked') }}
                </p>
              </div>
            </div>
          </div>
        </aside>
      </form>
    </template>
  </div>
</template>
