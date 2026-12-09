/** 加载指示器组件。 */
<script setup lang="ts">
import { LoaderCircle } from 'lucide-vue-next'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = withDefaults(defineProps<{ size?: 'sm' | 'md' | 'lg'; label?: string }>(), {
  size: 'md',
  label: '',
})
const { t } = useI18n()

/** 加载状态的提示文案。 */
const label = computed(() => props.label || t('common.loading'))
</script>

<template>
  <span class="inline-flex items-center gap-2 text-ink-muted" role="status" :aria-label="label">
    <LoaderCircle
      :class="{
        'size-4': size === 'sm',
        'size-6': size === 'md',
        'size-9': size === 'lg',
      }"
      class="animate-spin"
      aria-hidden="true"
    />
    <span class="sr-only">{{ label }}</span>
  </span>
</template>
