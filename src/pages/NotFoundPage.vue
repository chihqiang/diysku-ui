/** 404 页面。 */
<script setup lang="ts">
import { ArrowLeft, ArrowRight } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'

import { Button } from '@/components/ui/button'
import Logo from '@/components/ui/Logo.vue'

const { t } = useI18n()
</script>

<template>
  <div
    class="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-paper px-6 py-16"
  >
    <div
      class="absolute -top-24 -left-24 size-72 rounded-full bg-lime/60 blur-2xl"
      aria-hidden="true"
    />
    <div
      class="absolute -right-24 -bottom-24 size-80 rounded-full bg-blush blur-2xl"
      aria-hidden="true"
    />

    <div class="relative z-10 w-full max-w-2xl text-center">
      <Logo size="lg" class="justify-center" />
      <p class="mt-12 font-poster text-[clamp(6rem,20vw,12rem)] leading-none text-brand-500">404</p>
      <h1 class="mt-2 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
        {{ t('notFound.title') }}
      </h1>
      <p class="mx-auto mt-4 max-w-md text-sm leading-relaxed text-ink-muted">
        {{ t('notFound.body') }}
      </p>
      <div class="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <RouterLink to="/">
          <Button size="lg">
            <ArrowLeft class="size-4" aria-hidden="true" />
            {{ t('notFound.home') }}
          </Button>
        </RouterLink>
        <RouterLink to="/products">
          <Button variant="outline" size="lg">
            {{ t('notFound.shop') }}
            <ArrowRight class="size-4" aria-hidden="true" />
          </Button>
        </RouterLink>
      </div>
    </div>
  </div>
</template>
