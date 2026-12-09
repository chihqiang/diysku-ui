/** 用户评价卡片组件。 */
<script setup lang="ts">
import { Quote } from 'lucide-vue-next'

import type { Testimonial } from '@/types'
import RatingStars from '@/components/ui/RatingStars.vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps<{ testimonial: Testimonial }>()
const { t, te } = useI18n()

/** 用户评价文案。 */
const quote = computed(() => {
  const key = `testimonials.${props.testimonial.id}.quote`
  return te(key) ? t(key) : props.testimonial.quote
})

/** 评价者身份文案。 */
const role = computed(() => {
  const key = `testimonials.${props.testimonial.id}.role`
  return te(key) ? t(key) : props.testimonial.role
})
</script>

<template>
  <figure
    class="flex h-full flex-col justify-between rounded-3xl p-6"
    :style="{ backgroundColor: testimonial.accent }"
  >
    <div>
      <Quote class="size-7 text-ink/20" aria-hidden="true" />
      <blockquote class="mt-4 text-sm leading-relaxed font-medium text-ink/80">
        “{{ quote }}”
      </blockquote>
    </div>
    <figcaption class="mt-6 flex items-center justify-between gap-4">
      <div class="flex items-center gap-3">
        <span
          class="grid size-10 place-items-center rounded-full bg-ink text-xs font-bold text-paper"
        >
          {{ testimonial.initials }}
        </span>
        <div>
          <p class="text-xs font-semibold text-ink">{{ testimonial.author }}</p>
          <p class="text-[11px] text-ink/50">{{ role }}</p>
        </div>
      </div>
      <RatingStars :rating="testimonial.rating" />
    </figcaption>
  </figure>
</template>
