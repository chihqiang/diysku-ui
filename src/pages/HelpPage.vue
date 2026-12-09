/** 帮助中心页面。 */
<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'

import { SUPPORT_EMAIL } from '@/constants/app'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/ui/EmptyState.vue'

const route = useRoute()
const { t } = useI18n()

const pages = computed<
  Record<string, { title: string; intro: string; sections: { title: string; body: string }[] }>
>(() => ({
  shipping: {
    title: t('help.shippingTitle'),
    intro: t('help.shippingIntro'),
    sections: [
      { title: t('help.productionTitle'), body: t('help.productionBody') },
      { title: t('help.deliveryTitle'), body: t('help.deliveryBody') },
      {
        title: t('help.returnsTitle'),
        body: t('help.returnsBody', { supportEmail: SUPPORT_EMAIL }),
      },
      { title: t('help.dutiesTitle'), body: t('help.dutiesBody') },
    ],
  },
  faq: {
    title: t('help.faqTitle'),
    intro: t('help.faqIntro'),
    sections: [
      { title: t('help.faq1Title'), body: t('help.faq1Body') },
      { title: t('help.faq2Title'), body: t('help.faq2Body') },
      { title: t('help.faq3Title'), body: t('help.faq3Body') },
      { title: t('help.faq4Title'), body: t('help.faq4Body') },
      { title: t('help.faq5Title'), body: t('help.faq5Body') },
      { title: t('help.faq6Title'), body: t('help.faq6Body') },
    ],
  },
  contact: {
    title: t('help.contactTitle'),
    intro: t('help.contactIntro'),
    sections: [
      {
        title: t('help.contactEmail'),
        body: t('help.contactEmailBody', { supportEmail: SUPPORT_EMAIL }),
      },
      { title: t('help.contactPhone'), body: t('help.contactPhoneBody') },
      { title: t('help.contactStudio'), body: t('help.contactStudioBody') },
    ],
  },
}))

/** 当前的帮助话题页面。 */
const page = computed(() => pages.value[String(route.params.topic)] ?? null)
</script>

<template>
  <div class="page-shell py-12 lg:py-20">
    <div v-if="page" class="mx-auto max-w-3xl">
      <p class="eyebrow">{{ t('help.centre') }}</p>
      <h1
        class="mt-3 font-display text-4xl leading-[1.02] font-semibold tracking-tight sm:text-5xl"
      >
        {{ page.title }}
      </h1>
      <p class="mt-4 max-w-2xl text-sm leading-relaxed text-ink-muted">{{ page.intro }}</p>

      <div class="mt-10 divide-y divide-line border-y border-line">
        <details
          v-for="(section, index) in page.sections"
          :key="section.title"
          class="group"
          :open="index === 0"
        >
          <summary
            class="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-left"
          >
            <span class="font-display text-xl font-semibold text-ink">{{ section.title }}</span>
            <span class="text-xl text-ink-muted transition-transform group-open:rotate-45">+</span>
          </summary>
          <p class="max-w-2xl pb-6 text-sm leading-relaxed text-ink-muted">{{ section.body }}</p>
        </details>
      </div>

      <div class="mt-10 rounded-3xl bg-ink p-6 text-paper sm:p-8">
        <h2 class="font-display text-2xl font-semibold">{{ t('help.stuckTitle') }}</h2>
        <p class="mt-2 max-w-lg text-sm text-paper/60">{{ t('help.stuckBody') }}</p>
        <a :href="`mailto:${SUPPORT_EMAIL}`" class="mt-5 inline-block">
          <Button variant="lime">{{ t('help.emailStudio') }}</Button>
        </a>
      </div>
    </div>

    <EmptyState v-else :title="t('help.notFoundTitle')" :description="t('help.notFoundBody')">
      <template #action>
        <RouterLink to="/help/faq"
          ><Button>{{ t('help.readFaq') }}</Button></RouterLink
        >
      </template>
    </EmptyState>
  </div>
</template>
