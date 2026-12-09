/** 界面交互状态仓库。 */
import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useUiStore = defineStore('ui', () => {
  const cartOpen = ref(false)
  const mobileMenuOpen = ref(false)
  const searchOpen = ref(false)

  /**
   * 打开购物车抽屉。
   */
  function openCart(): void {
    cartOpen.value = true
  }

  /**
   * 关闭购物车抽屉。
   */
  function closeCart(): void {
    cartOpen.value = false
  }

  /**
   * 打开搜索对话框。
   */
  function openSearch(): void {
    searchOpen.value = true
  }

  /**
   * 关闭搜索对话框。
   */
  function closeSearch(): void {
    searchOpen.value = false
  }

  return {
    cartOpen,
    mobileMenuOpen,
    searchOpen,
    openCart,
    closeCart,
    openSearch,
    closeSearch,
  }
})
