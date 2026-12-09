/** 订单状态徽标组件。 */
<script setup lang="ts">
import { computed } from 'vue'

import Badge from '@/components/ui/Badge.vue'
import { useLabels } from '@/composables/useLabels'
import type { OrderStatus } from '@/types'
import { orderStatusTone } from '@/utils/status'

const props = defineProps<{ status: OrderStatus }>()
const labels = useLabels()

/** 订单状态徽章的配色。 */
const tone = computed(() => orderStatusTone(props.status))

/** 展示用文案。 */
const label = computed(() => labels.orderStatus(props.status))
</script>

<template>
  <Badge :tone="tone">{{ label }}</Badge>
</template>
