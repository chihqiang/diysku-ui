/** 站点页脚组件。 */
<script setup lang="ts">
import { ArrowUpRight, Instagram, Youtube } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { toast } from 'vue-sonner'

import { SUPPORT_EMAIL } from '@/constants/app'
import LanguageSwitcher from '@/components/ui/LanguageSwitcher.vue'
import { Button } from '@/components/ui/button'
import Input from '@/components/ui/Input.vue'
import Logo from '@/components/ui/Logo.vue'

const email = ref('')
const { t } = useI18n()

/** 页脚链接分栏数据。 */
const columns = computed(() => [
  {
    title: t('footer.shop'),
    links: [
      { label: t('footer.allProducts'), to: '/products' },
      { label: t('footer.tshirts'), to: '/products?category=t-shirts' },
      { label: t('footer.hoodies'), to: '/products?category=hoodies' },
      { label: t('footer.bags'), to: '/products?category=bags' },
      { label: t('footer.homeLiving'), to: '/products?category=home-living' },
    ],
  },
  {
    title: t('footer.studio'),
    links: [
      { label: t('footer.openDesigner'), to: '/studio' },
      { label: t('footer.templates'), to: '/studio' },
      { label: t('footer.cliparts'), to: '/studio' },
      { label: t('footer.savedDesigns'), to: '/account/designs' },
    ],
  },
  {
    title: t('footer.help'),
    links: [
      { label: t('footer.trackOrder'), to: '/account/orders' },
      { label: t('footer.shippingReturns'), to: '/help/shipping' },
      { label: t('footer.contactUs'), to: `mailto:${SUPPORT_EMAIL}` },
      { label: t('footer.faq'), to: '/help/faq' },
    ],
  },
])

/**
 * 提交邮件订阅请求。
 */
function subscribe(): void {
  if (!email.value.includes('@')) {
    toast.error(t('footer.subscribeInvalid'))
    return
  }
  toast.success(t('footer.subscribeSuccess'), {
    description: t('footer.subscribeSuccessBody'),
  })
  email.value = ''
}
</script>

<template>
  <footer class="mt-24 border-t border-line bg-ink text-paper">
    <div class="page-shell py-14 lg:py-20">
      <div class="grid gap-12 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <p class="eyebrow text-paper/50">{{ t('footer.stayInLoop') }}</p>
          <h2
            class="mt-4 max-w-xl font-display text-4xl leading-[1.05] font-semibold tracking-tight sm:text-5xl"
          >
            {{ t('footer.newsletterTitle') }}
          </h2>
          <form class="mt-8 flex max-w-md flex-col gap-3 sm:flex-row" @submit.prevent="subscribe">
            <Input
              v-model="email"
              type="email"
              :placeholder="t('footer.emailPlaceholder')"
              :aria-label="t('checkout.email')"
              class="border-paper/20 bg-paper/10 text-paper placeholder:text-paper/40 focus:border-paper/50"
            />
            <Button type="submit" variant="lime" class="shrink-0">{{
              t('footer.subscribe')
            }}</Button>
          </form>
          <p class="mt-3 text-[11px] text-paper/40">{{ t('footer.noSpam') }}</p>
        </div>

        <div class="grid grid-cols-2 gap-8 sm:grid-cols-3">
          <div v-for="column in columns" :key="column.title">
            <h3 class="text-[10px] font-bold tracking-[0.2em] text-paper/40 uppercase">
              {{ column.title }}
            </h3>
            <ul class="mt-4 space-y-2.5">
              <li v-for="link in column.links" :key="link.label">
                <RouterLink
                  v-if="!link.to.startsWith('mailto')"
                  :to="link.to"
                  class="text-sm text-paper/70 transition-colors hover:text-paper"
                >
                  {{ link.label }}
                </RouterLink>
                <a
                  v-else
                  :href="link.to"
                  class="text-sm text-paper/70 transition-colors hover:text-paper"
                >
                  {{ link.label }}
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div
        class="mt-16 flex flex-col gap-8 border-t border-paper/10 pt-8 lg:flex-row lg:items-center lg:justify-between"
      >
        <div class="flex items-center gap-6">
          <Logo theme="dark" />
          <p class="max-w-xs text-xs leading-relaxed text-paper/40">
            {{ t('footer.description') }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-paper/50">
          <a
            href="https://instagram.com"
            target="_blank"
            rel="noreferrer"
            class="inline-flex items-center gap-1.5 hover:text-paper"
          >
            <Instagram class="size-4" aria-hidden="true" /> Instagram
            <ArrowUpRight class="size-3" aria-hidden="true" />
          </a>
          <a
            href="https://youtube.com"
            target="_blank"
            rel="noreferrer"
            class="inline-flex items-center gap-1.5 hover:text-paper"
          >
            <Youtube class="size-4" aria-hidden="true" /> YouTube
            <ArrowUpRight class="size-3" aria-hidden="true" />
          </a>
          <LanguageSwitcher theme="dark" />
          <span>{{ t('footer.rights', { year: new Date().getFullYear() }) }}</span>
          <span class="hidden h-3 w-px bg-paper/20 sm:block" aria-hidden="true" />
          <a href="#" class="hover:text-paper">{{ t('footer.privacy') }}</a>
          <a href="#" class="hover:text-paper">{{ t('footer.terms') }}</a>
        </div>
      </div>
    </div>
  </footer>
</template>
