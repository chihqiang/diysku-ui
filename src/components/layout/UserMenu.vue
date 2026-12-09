/** 用户下拉菜单组件。 */
<script setup lang="ts">
import { LayoutDashboard, LogOut, Package, Palette, User } from 'lucide-vue-next'
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from 'reka-ui'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'

import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const { t } = useI18n()

/**
 * 跳转到指定路由。
 */
function go(to: string): void {
  void router.push(to)
}

/**
 * 退出当前登录账号。
 */
function logout(): void {
  auth.logout()
  void router.push('/')
}
</script>

<template>
  <DropdownMenuRoot>
    <DropdownMenuTrigger
      class="grid size-10 place-items-center rounded-full bg-ink text-xs font-bold text-paper transition-transform hover:scale-105"
      :aria-label="t('nav.openAccount')"
    >
      {{ auth.initials }}
    </DropdownMenuTrigger>
    <DropdownMenuPortal>
      <DropdownMenuContent
        :side-offset="10"
        align="end"
        class="z-[80] w-60 rounded-2xl border border-line bg-cream p-1.5 shadow-lift data-[state=open]:animate-fade-in"
      >
        <DropdownMenuLabel class="px-3 py-2">
          <span class="block truncate text-sm font-semibold text-ink">{{ auth.user?.name }}</span>
          <span class="block truncate text-xs text-ink-muted">{{ auth.user?.email }}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator class="my-1 h-px bg-line" />
        <DropdownMenuItem
          class="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-ink-soft outline-none data-[highlighted]:bg-paper-deep data-[highlighted]:text-ink"
          @select="go('/account')"
        >
          <User class="size-4" aria-hidden="true" /> {{ t('nav.myAccount') }}
        </DropdownMenuItem>
        <DropdownMenuItem
          class="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-ink-soft outline-none data-[highlighted]:bg-paper-deep data-[highlighted]:text-ink"
          @select="go('/account/orders')"
        >
          <Package class="size-4" aria-hidden="true" /> {{ t('nav.orders') }}
        </DropdownMenuItem>
        <DropdownMenuItem
          class="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-ink-soft outline-none data-[highlighted]:bg-paper-deep data-[highlighted]:text-ink"
          @select="go('/account/designs')"
        >
          <Palette class="size-4" aria-hidden="true" /> {{ t('nav.savedDesigns') }}
        </DropdownMenuItem>
        <DropdownMenuItem
          v-if="auth.isAdmin"
          class="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-ink-soft outline-none data-[highlighted]:bg-paper-deep data-[highlighted]:text-ink"
          @select="go('/admin')"
        >
          <LayoutDashboard class="size-4" aria-hidden="true" /> {{ t('nav.admin') }}
        </DropdownMenuItem>
        <DropdownMenuSeparator class="my-1 h-px bg-line" />
        <DropdownMenuItem
          class="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-red-600 outline-none data-[highlighted]:bg-red-50"
          @select="logout"
        >
          <LogOut class="size-4" aria-hidden="true" /> {{ t('nav.signOut') }}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>
