/** 注册页面。 */
<script setup lang="ts">
import { ArrowRight, Eye, EyeOff, Sparkles } from 'lucide-vue-next'
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'
import { z } from 'zod'

import { Button } from '@/components/ui/button'
import Input from '@/components/ui/Input.vue'
import Label from '@/components/ui/Label.vue'
import Logo from '@/components/ui/Logo.vue'
import { useAuthStore } from '@/stores/auth'
import { fieldErrors } from '@/utils/validation'

const auth = useAuthStore()
const router = useRouter()
const { t } = useI18n()

const form = reactive({ name: '', email: '', password: '', confirm: '' })
const errors = ref<Record<string, string>>({})
const showPassword = ref(false)
const submitting = ref(false)

/** 表单字段的校验规则集合。 */
const schema = computed(() =>
  z
    .object({
      name: z.string().trim().min(2, t('validation.nameMin')),
      email: z.string().trim().email(t('validation.email')),
      password: z.string().min(8, t('validation.passwordRegister')),
      confirm: z.string(),
    })
    .refine((value) => value.password === value.confirm, {
      message: t('validation.confirm'),
      path: ['confirm'],
    }),
)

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
    await auth.register({ name: form.name, email: form.email, password: form.password })
    toast.success(t('auth.accountReady'), {
      description: t('auth.accountReadyBody'),
    })
    await router.push('/account')
  } catch {
    toast.error(t('auth.unableRegister'))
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
        <p class="eyebrow mt-10">{{ t('auth.joinStudio') }}</p>
        <h1
          class="mt-3 font-display text-4xl leading-[1.02] font-semibold tracking-tight sm:text-5xl"
        >
          {{ t('auth.registerTitle') }}
        </h1>
        <p class="mt-3 max-w-sm text-sm text-ink-muted">
          {{ t('auth.registerSubtitle') }}
        </p>

        <form class="mt-8 space-y-4" @submit.prevent="submit">
          <div class="space-y-1.5">
            <Label for="name" required>{{ t('auth.name') }}</Label>
            <Input
              id="name"
              v-model="form.name"
              autocomplete="name"
              placeholder="Alex Morgan"
              :invalid="Boolean(errors.name)"
            />
            <p v-if="errors.name" class="text-[11px] text-red-600">{{ errors.name }}</p>
          </div>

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

          <div class="grid gap-4 sm:grid-cols-2">
            <div class="space-y-1.5">
              <Label for="password" required>{{ t('auth.password') }}</Label>
              <div class="relative">
                <Input
                  id="password"
                  v-model="form.password"
                  :type="showPassword ? 'text' : 'password'"
                  autocomplete="new-password"
                  :placeholder="t('auth.passwordPlaceholder')"
                  :invalid="Boolean(errors.password)"
                  class="pr-10"
                />
                <button
                  type="button"
                  class="absolute top-1/2 right-2.5 grid size-7 -translate-y-1/2 place-items-center rounded-full text-ink-muted hover:bg-ink/5"
                  :aria-label="showPassword ? t('auth.hidePassword') : t('auth.showPassword')"
                  @click="showPassword = !showPassword"
                >
                  <EyeOff v-if="showPassword" class="size-4" aria-hidden="true" />
                  <Eye v-else class="size-4" aria-hidden="true" />
                </button>
              </div>
              <p v-if="errors.password" class="text-[11px] text-red-600">{{ errors.password }}</p>
            </div>

            <div class="space-y-1.5">
              <Label for="confirm" required>{{ t('auth.confirmPassword') }}</Label>
              <Input
                id="confirm"
                v-model="form.confirm"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="new-password"
                :placeholder="t('auth.repeatPassword')"
                :invalid="Boolean(errors.confirm)"
              />
              <p v-if="errors.confirm" class="text-[11px] text-red-600">{{ errors.confirm }}</p>
            </div>
          </div>

          <Button type="submit" size="lg" block :loading="submitting">
            {{ t('auth.create') }}
            <ArrowRight class="size-4" aria-hidden="true" />
          </Button>
        </form>

        <p class="mt-4 text-[11px] leading-relaxed text-ink-muted">
          {{ t('auth.demoNote') }}
        </p>

        <p class="mt-6 text-sm text-ink-muted">
          {{ t('auth.already') }}
          <RouterLink to="/login" class="font-semibold text-ink underline underline-offset-4">
            {{ t('auth.signIn') }}
          </RouterLink>
        </p>
      </div>

      <div class="relative hidden overflow-hidden bg-blush lg:block">
        <div class="absolute inset-0 grid place-items-center p-10">
          <div class="w-full max-w-sm">
            <img
              src="/products/hoodie-front.png"
              alt="Heavyweight hoodie"
              class="w-full rounded-[2rem] bg-[#efe9df] object-cover"
            />
            <div class="mt-4 rounded-2xl bg-cream p-4">
              <Sparkles class="size-5 text-brand-500" aria-hidden="true" />
              <p class="mt-2 font-display text-xl leading-tight font-semibold">
                “{{ t('auth.registerQuote') }}”
              </p>
              <p class="mt-2 text-[10px] tracking-[0.14em] text-ink-muted uppercase">
                {{ t('auth.registerQuoteAuthor') }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
