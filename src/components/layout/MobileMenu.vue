/** 移动端导航菜单组件。 */
<script setup lang="ts">
import { ArrowRight, Package, Sparkles } from 'lucide-vue-next'
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'

import LanguageSwitcher from '@/components/ui/LanguageSwitcher.vue'
import Logo from '@/components/ui/Logo.vue'
import SideSheet from '@/components/ui/SideSheet.vue'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'

const ui = useUiStore()
const auth = useAuthStore()
const router = useRouter()
const { mobileMenuOpen } = storeToRefs(ui)
const { t } = useI18n()

/** 移动端导航链接列表。 */
const links = computed(() => [
  { label: t('footer.allProducts'), to: '/products', icon: Sparkles },
  { label: t('nav.studio'), to: '/studio', icon: ArrowRight },
  {
    label: t('nav.orders'),
    to: auth.isAuthenticated ? '/account/orders' : '/login',
    icon: Package,
  },
])

/**
 * 跳转到指定页面并关闭菜单。
 */
function navigate(to: string): void {
  mobileMenuOpen.value = false
  void router.push(to)
}
</script>

<template>
  <SideSheet v-model:open="mobileMenuOpen" :title="t('nav.menu')" side="left" class="max-w-sm">
    <div class="flex flex-col gap-8 px-6 py-8">
      <nav class="flex flex-col">
        <button
          v-for="link in links"
          :key="link.to"
          type="button"
          class="flex items-center justify-between border-b border-line py-4 text-left font-display text-2xl font-semibold text-ink"
          @click="navigate(link.to)"
        >
          {{ link.label }}
          <component :is="link.icon" class="size-5 text-ink-muted" aria-hidden="true" />
        </button>
      </nav>

      <div class="rounded-3xl bg-lime p-5">
        <p class="font-display text-xl leading-tight font-semibold text-ink">
          {{ t('nav.mobileCta') }}
        </p>
        <Button variant="dark" class="mt-4" block @click="navigate('/studio')">
          {{ t('home.startDesigning') }}
        </Button>
      </div>

      <div
        class="flex items-center justify-between rounded-2xl border border-line bg-cream px-4 py-3"
      >
        <span class="text-xs font-semibold text-ink-soft">{{ t('nav.language') }}</span>
        <LanguageSwitcher />
      </div>

      <div class="mt-auto flex items-center justify-between">
        <Logo size="sm" />
        <RouterLink
          v-if="!auth.isAuthenticated"
          to="/login"
          class="text-sm font-semibold text-ink underline underline-offset-4"
          @click="mobileMenuOpen = false"
        >
          {{ t('nav.signIn') }}
        </RouterLink>
        <span v-else class="text-xs text-ink-muted">{{ auth.user?.email }}</span>
      </div>
    </div>
  </SideSheet>
</template>
