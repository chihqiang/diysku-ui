/** 后台管理页面布局。 */
<script setup lang="ts">
import {
  ArrowUpRight,
  ClipboardList,
  LayoutDashboard,
  Library,
  LogOut,
  Package,
  Settings,
  ShoppingBag,
  Store,
} from 'lucide-vue-next'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'

import Logo from '@/components/ui/Logo.vue'
import LanguageSwitcher from '@/components/ui/LanguageSwitcher.vue'
import { useAuthStore } from '@/stores/auth'
import { cn } from '@/utils/cn'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const { t } = useI18n()

/** 后台导航菜单项。 */
const navItems = computed(() => [
  { label: t('admin.dashboard'), to: '/admin', icon: LayoutDashboard, exact: true },
  { label: t('admin.orders'), to: '/admin/orders', icon: ShoppingBag },
  { label: t('admin.outlineRequests'), to: '/admin/outline-requests', icon: ClipboardList },
  { label: t('admin.products'), to: '/admin/products', icon: Package },
  { label: t('admin.library'), to: '/admin/library', icon: Library },
  { label: t('admin.settings'), to: '/admin/settings', icon: Settings },
])

/** 当前选中的导航项。 */
const current = computed(
  () =>
    navItems.value.find((item) =>
      item.exact ? route.path === item.to : route.path.startsWith(item.to),
    ) ?? navItems.value[0]!,
)

/**
 * 判断导航项是否处于选中状态。
 */
function isActive(item: { to: string; exact?: boolean }): boolean {
  return item.exact ? route.path === item.to : route.path.startsWith(item.to)
}

/**
 * 退出登录并返回首页。
 */
function signOut(): void {
  auth.logout()
  void router.push('/login')
}
</script>

<template>
  <div class="min-h-dvh bg-[#f3efe7] text-ink">
    <aside
      class="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-paper/10 bg-ink text-paper lg:flex"
    >
      <div class="border-b border-paper/10 px-6 py-6">
        <Logo theme="dark" />
        <p class="mt-3 text-[9px] font-bold tracking-[0.24em] text-paper/35 uppercase">
          {{ t('admin.controlPanel') }}
        </p>
      </div>

      <nav class="flex-1 space-y-1 px-3 py-5">
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          :class="
            cn(
              'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors',
              isActive(item)
                ? 'bg-paper text-ink'
                : 'text-paper/60 hover:bg-paper/10 hover:text-paper',
            )
          "
        >
          <component :is="item.icon" class="size-4" aria-hidden="true" />
          {{ item.label }}
        </RouterLink>
      </nav>

      <div class="border-t border-paper/10 p-4">
        <div class="flex items-center gap-3 rounded-xl bg-paper/5 px-3 py-2.5">
          <span
            class="grid size-8 shrink-0 place-items-center rounded-full bg-lime text-[10px] font-bold text-ink"
          >
            {{ auth.initials }}
          </span>
          <div class="min-w-0">
            <p class="truncate text-xs font-semibold">{{ auth.user?.name }}</p>
            <p class="truncate text-[9px] text-paper/40">{{ auth.user?.email }}</p>
          </div>
        </div>
        <div class="mt-3 grid grid-cols-2 gap-2">
          <RouterLink
            to="/"
            class="flex items-center justify-center gap-1 rounded-lg bg-paper/10 py-2 text-[10px] font-semibold text-paper/70 hover:bg-paper/15 hover:text-paper"
          >
            <Store class="size-3" aria-hidden="true" />
            {{ t('admin.store') }}
          </RouterLink>
          <button
            type="button"
            class="flex items-center justify-center gap-1 rounded-lg bg-paper/10 py-2 text-[10px] font-semibold text-paper/70 hover:bg-paper/15 hover:text-paper"
            @click="signOut"
          >
            <LogOut class="size-3" aria-hidden="true" />
            {{ t('admin.signOut') }}
          </button>
        </div>
      </div>
    </aside>

    <div class="lg:pl-64">
      <header class="sticky top-0 z-30 border-b border-line bg-[#f3efe7]/90 backdrop-blur-xl">
        <div class="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <div class="flex min-w-0 items-center gap-3">
            <div class="lg:hidden">
              <Logo size="sm" />
            </div>
            <div class="hidden lg:block">
              <p class="text-[9px] font-bold tracking-[0.18em] text-ink-muted uppercase">
                {{ t('admin.admin') }}
              </p>
              <h1 class="font-display text-xl leading-tight font-semibold text-ink">
                {{ current.label }}
              </h1>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <RouterLink
              to="/"
              class="hidden items-center gap-1.5 rounded-full border border-line bg-cream px-3 py-2 text-[11px] font-semibold text-ink sm:inline-flex"
            >
              {{ t('admin.viewStorefront') }}
              <ArrowUpRight class="size-3" aria-hidden="true" />
            </RouterLink>
            <LanguageSwitcher />
            <span
              class="grid size-9 place-items-center rounded-full bg-ink text-[10px] font-bold text-paper"
            >
              {{ auth.initials }}
            </span>
          </div>
        </div>

        <nav class="no-scrollbar flex gap-1 overflow-x-auto px-4 pb-3 lg:hidden">
          <RouterLink
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            :class="
              cn(
                'flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold',
                isActive(item) ? 'bg-ink text-paper' : 'border border-line bg-cream text-ink-soft',
              )
            "
          >
            <component :is="item.icon" class="size-3.5" aria-hidden="true" />
            {{ item.label }}
          </RouterLink>
        </nav>
      </header>

      <main class="px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        <RouterView />
      </main>
    </div>
  </div>
</template>
