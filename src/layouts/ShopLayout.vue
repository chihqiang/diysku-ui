/** 商城页面布局。 */
<script setup lang="ts">
import { watch } from 'vue'
import { useRoute } from 'vue-router'

import CartDrawer from '@/components/layout/CartDrawer.vue'
import MobileMenu from '@/components/layout/MobileMenu.vue'
import SearchDialog from '@/components/layout/SearchDialog.vue'
import SiteFooter from '@/components/layout/SiteFooter.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import AnnouncementBar from '@/components/layout/AnnouncementBar.vue'
import { useUiStore } from '@/stores/ui'

const ui = useUiStore()
const route = useRoute()

/**
 * 路由切换时关闭购物车、搜索框与移动端菜单。
 */
watch(
  () => route.fullPath,
  () => {
    ui.closeCart()
    ui.closeSearch()
    ui.mobileMenuOpen = false
  },
)
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <AnnouncementBar />
    <SiteHeader />
    <main class="flex-1">
      <RouterView />
    </main>
    <SiteFooter />

    <CartDrawer />
    <MobileMenu />
    <SearchDialog />
  </div>
</template>
