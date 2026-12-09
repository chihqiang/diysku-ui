import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import Button from '@/components/ui/button/Button.vue'

describe('Button', () => {
  it('renders a primary button with its slot content', () => {
    const wrapper = mount(Button, { slots: { default: 'Add to bag' } })

    expect(wrapper.text()).toContain('Add to bag')
    expect(wrapper.classes()).toContain('bg-brand-500')
    expect(wrapper.attributes('type')).toBe('button')
  })

  it('supports dark variants, custom size and loading state', () => {
    const wrapper = mount(Button, {
      props: { variant: 'dark', size: 'lg', loading: true },
      slots: { default: 'Saving' },
    })

    expect(wrapper.classes()).toContain('bg-ink')
    expect(wrapper.attributes('disabled')).toBeDefined()
    expect(wrapper.find('svg.animate-spin').exists()).toBe(true)
  })
})
