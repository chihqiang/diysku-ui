/** 顶部公告栏组件。 */
<script setup lang="ts">
import { ArrowUpRight } from 'lucide-vue-next'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { SUPPORT_EMAIL } from '@/constants/app'
import { useShopStore } from '@/stores/shop'

const shop = useShopStore()
const { t, locale } = useI18n()

/** 顶部公告文案。 */
const announcement = computed(() =>
  locale.value === 'zh-CN' ? t('announcement') : (shop.settings?.announcement ?? t('announcement')),
)
</script>

<template>
  <div class="bg-ink text-paper">
    <div
      class="page-shell flex h-9 items-center justify-between gap-4 text-[10px] tracking-[0.08em]"
    >
      <p class="truncate font-medium opacity-80">{{ announcement }}</p>
      <div class="hidden items-center gap-5 font-semibold uppercase sm:flex">
        <RouterLink
          to="/account/orders"
          class="inline-flex items-center gap-1 opacity-80 transition-opacity hover:opacity-100"
        >
          {{ t('nav.trackOrder') }}
          <ArrowUpRight class="size-3" aria-hidden="true" />
        </RouterLink>
        <span class="h-3 w-px bg-paper/20" aria-hidden="true" />
        <a
          :href="`mailto:${SUPPORT_EMAIL}`"
          class="opacity-80 transition-opacity hover:opacity-100"
        >
          {{ t('nav.help') }}
        </a>
      </div>
    </div>
  </div>
</template>
