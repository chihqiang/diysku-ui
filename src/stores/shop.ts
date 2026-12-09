/** 店铺数据状态仓库。 */
import { defineStore } from 'pinia'
import { ref } from 'vue'

import type { ShopSettings } from '@/types'
import { getSettings } from '@/services/catalog.service'

export const useShopStore = defineStore('shop', () => {
  const settings = ref<ShopSettings | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  /**
   * 加载店铺数据，可强制刷新。
   */
  async function load(force = false): Promise<void> {
    if (settings.value && !force) return
    loading.value = true
    error.value = null
    try {
      settings.value = await getSettings()
    } catch (caught) {
      error.value = caught instanceof Error ? caught.message : 'Unable to load shop settings'
    } finally {
      loading.value = false
    }
  }

  return { settings, loading, error, load }
})
