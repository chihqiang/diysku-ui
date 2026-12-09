/** 登录页面。 */
<script setup lang="ts">
import { ArrowRight, Eye, EyeOff, LockKeyhole, Sparkles } from 'lucide-vue-next'
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'
import { z } from 'zod'

import {
  DEMO_ADMIN_EMAIL,
  DEMO_ADMIN_PASSWORD,
  DEMO_CUSTOMER_EMAIL,
  DEMO_CUSTOMER_PASSWORD,
} from '@/constants/app'
import { Button } from '@/components/ui/button'
import Input from '@/components/ui/Input.vue'
import Label from '@/components/ui/Label.vue'
import Logo from '@/components/ui/Logo.vue'
import { useAuthStore } from '@/stores/auth'
import { fieldErrors } from '@/utils/validation'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const { t } = useI18n()

const form = reactive({ email: '', password: '' })
const errors = ref<Record<string, string>>({})
const showPassword = ref(false)
const submitting = ref(false)

/** 表单字段的校验规则集合。 */
const schema = computed(() =>
  z.object({
    email: z.string().trim().email(t('validation.email')),
    password: z.string().min(6, t('validation.passwordMin')),
  }),
)

/**
 * 填入演示账号并登录。
 */
function useDemo(email: string, password: string): void {
  form.email = email
  form.password = password
  errors.value = {}
}

/**
 * 提交当前表单。
 */
async function submit(): Promise<void> {
  errors.value = {}
  const parsed = schema.value.safeParse(form)
  if (!parsed.success) {
    errors.value = fieldErrors(parsed.error)
    return
  }

  submitting.value = true
  try {
    await auth.login({ email: form.email, password: form.password })
    toast.success(t('auth.welcomeToast', { name: auth.user?.name.split(' ')[0] ?? '' }))
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : null
    if (redirect) {
      await router.push(redirect)
    } else {
      await router.push(auth.isAdmin ? '/admin' : '/account')
    }
  } catch {
    toast.error(t('auth.unableSignIn'))
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="page-shell py-12 lg:py-20">
    <div class="grid overflow-hidden rounded-[2.5rem] border border-line bg-cream lg:grid-cols-2">
      <div class="flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-16">
        <Logo />
        <p class="eyebrow mt-10">{{ t('auth.welcomeBack') }}</p>
        <h1
          class="mt-3 font-display text-4xl leading-[1.02] font-semibold tracking-tight sm:text-5xl"
        >
          {{ t('auth.signInTitle') }}
        </h1>
        <p class="mt-3 max-w-sm text-sm text-ink-muted">
          {{ t('auth.signInSubtitle') }}
        </p>

        <form class="mt-8 space-y-4" @submit.prevent="submit">
          <div class="space-y-1.5">
            <Label for="email" required>{{ t('auth.email') }}</Label>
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
            <Label for="password" required>{{ t('auth.password') }}</Label>
            <div class="relative">
              <Input
                id="password"
                v-model="form.password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="current-password"
                placeholder="••••••••"
                :invalid="Boolean(errors.password)"
                class="pr-11"
              />
              <button
                type="button"
                class="absolute top-1/2 right-3 grid size-7 -translate-y-1/2 place-items-center rounded-full text-ink-muted hover:bg-ink/5"
                :aria-label="showPassword ? t('auth.hidePassword') : t('auth.showPassword')"
                @click="showPassword = !showPassword"
              >
                <EyeOff v-if="showPassword" class="size-4" aria-hidden="true" />
                <Eye v-else class="size-4" aria-hidden="true" />
              </button>
            </div>
            <p v-if="errors.password" class="text-[11px] text-red-600">{{ errors.password }}</p>
          </div>

          <Button type="submit" size="lg" block :loading="submitting">
            {{ t('auth.signIn') }}
            <ArrowRight class="size-4" aria-hidden="true" />
          </Button>
        </form>

        <div class="mt-6 rounded-2xl border border-dashed border-line bg-paper px-4 py-3">
          <div class="flex items-center gap-2 text-[11px] font-semibold text-ink">
            <LockKeyhole class="size-3.5 text-brand-500" aria-hidden="true" />
            {{ t('auth.demoAccounts') }}
          </div>
          <div class="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              class="rounded-full border border-line bg-cream px-3 py-1.5 text-[11px] font-semibold text-ink-soft hover:border-ink/30"
              @click="useDemo(DEMO_CUSTOMER_EMAIL, DEMO_CUSTOMER_PASSWORD)"
            >
              {{ t('auth.customerEmail', { email: DEMO_CUSTOMER_EMAIL }) }}
            </button>
            <button
              type="button"
              class="rounded-full border border-line bg-cream px-3 py-1.5 text-[11px] font-semibold text-ink-soft hover:border-ink/30"
              @click="useDemo(DEMO_ADMIN_EMAIL, DEMO_ADMIN_PASSWORD)"
            >
              {{ t('auth.adminEmail', { email: DEMO_ADMIN_EMAIL }) }}
            </button>
          </div>
          <p class="mt-2 text-[10px] text-ink-muted">
            {{
              t('auth.passwords', {
                customerPassword: DEMO_CUSTOMER_PASSWORD,
                adminPassword: DEMO_ADMIN_PASSWORD,
              })
            }}
          </p>
        </div>

        <p class="mt-6 text-sm text-ink-muted">
          {{ t('auth.newHere') }}
          <RouterLink to="/register" class="font-semibold text-ink underline underline-offset-4">
            {{ t('auth.createAccount') }}
          </RouterLink>
        </p>
      </div>

      <div class="relative hidden overflow-hidden bg-lime lg:block">
        <div class="absolute inset-0 grid place-items-center p-10">
          <div class="relative w-full max-w-sm">
            <div class="absolute -inset-4 rotate-3 rounded-[2rem] bg-cream/40" aria-hidden="true" />
            <img
              src="/products/tote-front.png"
              alt="Canvas tote with a custom design"
              class="relative w-full rounded-[2rem] bg-[#efe9df] object-cover"
            />
            <div
              class="absolute right-4 bottom-5 left-4 rounded-2xl bg-ink/90 p-4 text-paper backdrop-blur"
            >
              <Sparkles class="size-5 text-lime" aria-hidden="true" />
              <p class="mt-2 font-display text-xl leading-tight font-semibold">
                “{{ t('auth.loginQuote') }}”
              </p>
              <p class="mt-2 text-[10px] tracking-[0.14em] text-paper/50 uppercase">
                {{ t('auth.loginQuoteAuthor') }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
