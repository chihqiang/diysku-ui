/** 账户设置页面。 */
<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'
import { z } from 'zod'

import { Button } from '@/components/ui/button'
import Input from '@/components/ui/Input.vue'
import Label from '@/components/ui/Label.vue'
import Select from '@/components/ui/Select.vue'
import { countries } from '@/constants/shop'
import { useAuthStore } from '@/stores/auth'
import type { Address } from '@/types'
import { fieldErrors } from '@/utils/validation'

const auth = useAuthStore()
const { t } = useI18n()
const saving = ref(false)
const errors = ref<Record<string, string>>({})

const form = reactive({
  name: auth.user?.name ?? '',
  phone: auth.user?.phone ?? '',
  email: auth.user?.email ?? '',
  line1: auth.user?.defaultAddress?.line1 ?? '',
  line2: auth.user?.defaultAddress?.line2 ?? '',
  city: auth.user?.defaultAddress?.city ?? '',
  region: auth.user?.defaultAddress?.region ?? '',
  postalCode: auth.user?.defaultAddress?.postalCode ?? '',
  countryCode: auth.user?.defaultAddress?.countryCode ?? 'US',
})

/**
 * 用户信息加载后回填个人资料表单。
 */
watch(
  () => auth.user,
  (user) => {
    if (!user) return
    form.name = user.name
    form.phone = user.phone ?? ''
    form.email = user.email
    form.line1 = user.defaultAddress?.line1 ?? ''
    form.line2 = user.defaultAddress?.line2 ?? ''
    form.city = user.defaultAddress?.city ?? ''
    form.region = user.defaultAddress?.region ?? ''
    form.postalCode = user.defaultAddress?.postalCode ?? ''
    form.countryCode = user.defaultAddress?.countryCode ?? 'US'
  },
)

/** 表单字段的校验规则集合。 */
const schema = computed(() =>
  z.object({
    name: z.string().trim().min(2, t('validation.nameMin')),
    phone: z.string(),
    line1: z.string(),
    line2: z.string(),
    city: z.string(),
    region: z.string(),
    postalCode: z.string(),
    countryCode: z.string(),
  }),
)

/**
 * 保存账户设置。
 */
async function save(): Promise<void> {
  errors.value = {}
  const parsed = schema.value.safeParse(form)
  if (!parsed.success) {
    errors.value = fieldErrors(parsed.error)
    return
  }

  saving.value = true
  try {
    const nameParts = form.name.trim().split(/\s+/)
    const address: Address | undefined = form.line1
      ? {
          firstName: nameParts[0] ?? '',
          lastName: nameParts.slice(1).join(' '),
          line1: form.line1,
          line2: form.line2,
          city: form.city,
          region: form.region,
          postalCode: form.postalCode,
          countryCode: form.countryCode,
        }
      : undefined

    await auth.updateProfile({
      name: form.name.trim(),
      phone: form.phone,
      defaultAddress: address,
    })
    toast.success(t('accountSettings.saved'))
  } catch {
    toast.error(t('accountSettings.saveError'))
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <div>
      <p class="eyebrow">{{ t('accountSettings.eyebrow') }}</p>
      <h1 class="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
        {{ t('accountSettings.title') }}
      </h1>
      <p class="mt-2 text-sm text-ink-muted">{{ t('accountSettings.intro') }}</p>
    </div>

    <form class="mt-7 space-y-6" @submit.prevent="save">
      <section class="rounded-3xl border border-line bg-cream p-5 sm:p-6">
        <h2 class="font-display text-xl font-semibold text-ink">
          {{ t('accountSettings.personal') }}
        </h2>
        <div class="mt-4 grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <Label for="name" required>{{ t('accountSettings.name') }}</Label>
            <Input id="name" v-model="form.name" :invalid="Boolean(errors.name)" />
            <p v-if="errors.name" class="text-[11px] text-red-600">{{ errors.name }}</p>
          </div>
          <div class="space-y-1.5">
            <Label for="phone">{{ t('accountSettings.phone') }}</Label>
            <Input id="phone" v-model="form.phone" type="tel" />
          </div>
          <div class="space-y-1.5 sm:col-span-2">
            <Label for="email">{{ t('accountSettings.email') }}</Label>
            <Input id="email" v-model="form.email" type="email" disabled />
            <p class="text-[10px] text-ink-muted">{{ t('accountSettings.emailHint') }}</p>
          </div>
        </div>
      </section>

      <section class="rounded-3xl border border-line bg-cream p-5 sm:p-6">
        <h2 class="font-display text-xl font-semibold text-ink">
          {{ t('accountSettings.defaultAddress') }}
        </h2>
        <p class="mt-1 text-[11px] text-ink-muted">{{ t('accountSettings.addressHint') }}</p>
        <div class="mt-4 grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5 sm:col-span-2">
            <Label for="line1">{{ t('accountSettings.street') }}</Label>
            <Input id="line1" v-model="form.line1" autocomplete="address-line1" />
          </div>
          <div class="space-y-1.5 sm:col-span-2">
            <Label for="line2">{{ t('accountSettings.line2') }}</Label>
            <Input id="line2" v-model="form.line2" autocomplete="address-line2" />
          </div>
          <div class="space-y-1.5">
            <Label for="city">{{ t('accountSettings.city') }}</Label>
            <Input id="city" v-model="form.city" autocomplete="address-level2" />
          </div>
          <div class="space-y-1.5">
            <Label for="region">{{ t('accountSettings.region') }}</Label>
            <Input id="region" v-model="form.region" autocomplete="address-level1" />
          </div>
          <div class="space-y-1.5">
            <Label for="postalCode">{{ t('accountSettings.postalCode') }}</Label>
            <Input id="postalCode" v-model="form.postalCode" autocomplete="postal-code" />
          </div>
          <div class="space-y-1.5">
            <Label for="country">{{ t('accountSettings.country') }}</Label>
            <Select id="country" v-model="form.countryCode" :options="countries" />
          </div>
        </div>
      </section>

      <div class="flex justify-end">
        <Button type="submit" :loading="saving">{{ t('accountSettings.save') }}</Button>
      </div>
    </form>

    <section class="mt-6 rounded-3xl border border-line bg-paper-deep p-5 sm:p-6">
      <h2 class="text-sm font-semibold text-ink">{{ t('accountSettings.demoMode') }}</h2>
      <p class="mt-1 max-w-xl text-[11px] leading-relaxed text-ink-muted">
        {{ t('accountSettings.demoText') }}
      </p>
    </section>
  </div>
</template>
