/** 应用根组件，负责承载全局布局与路由出口。 */
<script setup lang="ts">
import { onMounted } from 'vue'
import { Toaster } from 'vue-sonner'

import { useShopStore } from '@/stores/shop'

const shop = useShopStore()

/**
 * 组件挂载后加载商城配置。
 */
onMounted(() => {
  void shop.load()
})
</script>

<template>
  <RouterView />

  <Toaster
    position="bottom-right"
    :gap="10"
    :toast-options="{
      class: 'rounded-2xl border border-line bg-cream text-ink shadow-lift',
    }"
  />
</template>
