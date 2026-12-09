/** 站点顶部导航组件。 */
<script setup lang="ts">
import { Menu, Search, ShoppingBag } from 'lucide-vue-next'
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'

import { Button } from '@/components/ui/button'
import LanguageSwitcher from '@/components/ui/LanguageSwitcher.vue'
import Logo from '@/components/ui/Logo.vue'
import { navLinks } from '@/constants/shop'
import { useAuthStore } from '@/stores/auth'
import { useCartStore } from '@/stores/cart'
import { useUiStore } from '@/stores/ui'
import { cn } from '@/utils/cn'
import UserMenu from './UserMenu.vue'

const route = useRoute()
const { t } = useI18n()
const cart = useCartStore()
const auth = useAuthStore()
const ui = useUiStore()
const { mobileMenuOpen } = storeToRefs(ui)

/**
 * 判断导航项是否处于选中状态。
 */
const isActive = (to: string) => {
  if (to === '/products') return route.path.startsWith('/products')
  if (to === '/studio') return route.path.startsWith('/studio')
  return route.path === to
}

/** 主行动按钮的跳转地址。 */
const ctaTo = computed(() => (auth.isAuthenticated ? '/studio' : '/studio'))
</script>

<template>
  <header
    class="sticky top-0 z-50 border-b border-line/70 bg-paper/90 backdrop-blur-xl supports-[backdrop-filter]:bg-paper/75"
  >
    <div class="page-shell flex h-16 items-center justify-between gap-4 lg:h-20">
      <div class="flex items-center gap-3">
        <button
          type="button"
          class="-ml-2 grid size-10 place-items-center rounded-full text-ink transition-colors hover:bg-ink/5 lg:hidden"
          :aria-label="t('nav.openMenu')"
          @click="mobileMenuOpen = true"
        >
          <Menu class="size-5" aria-hidden="true" />
        </button>
        <Logo />
      </div>

      <nav class="hidden items-center gap-1 lg:flex" :aria-label="t('nav.main')">
        <RouterLink
          v-for="link in navLinks"
          :key="link.to"
          :to="link.to"
          :class="
            cn(
              'rounded-full px-4 py-2 text-sm font-semibold transition-colors',
              isActive(link.to)
                ? 'bg-ink text-paper'
                : 'text-ink-soft hover:bg-ink/5 hover:text-ink',
            )
          "
        >
          {{ t(link.labelKey) }}
        </RouterLink>
      </nav>

      <div class="flex items-center gap-1 sm:gap-2">
        <button
          type="button"
          class="grid size-10 place-items-center rounded-full text-ink transition-colors hover:bg-ink/5"
          :aria-label="t('nav.searchProducts')"
          @click="ui.openSearch()"
        >
          <Search class="size-[18px]" aria-hidden="true" />
        </button>

        <LanguageSwitcher class="hidden sm:inline-flex" />
        <UserMenu v-if="auth.isAuthenticated" />
        <RouterLink
          v-else
          to="/login"
          class="hidden rounded-full px-4 py-2 text-sm font-semibold text-ink-soft transition-colors hover:bg-ink/5 hover:text-ink sm:inline-flex"
        >
          {{ t('nav.signIn') }}
        </RouterLink>

        <button
          type="button"
          class="relative grid size-10 place-items-center rounded-full text-ink transition-colors hover:bg-ink/5"
          :aria-label="t('nav.openBag')"
          @click="ui.openCart()"
        >
          <ShoppingBag class="size-[18px]" aria-hidden="true" />
          <span
            v-if="cart.totalQuantity"
            class="absolute top-0 right-0 grid min-w-4.5 place-items-center rounded-full bg-brand-500 px-1 text-[10px] leading-4.5 font-bold text-white"
          >
            {{ cart.totalQuantity }}
          </span>
        </button>

        <RouterLink :to="ctaTo" class="ml-1 hidden lg:block">
          <Button variant="dark" size="sm">{{ t('nav.designYours') }}</Button>
        </RouterLink>
      </div>
    </div>
  </header>
</template>
