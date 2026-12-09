/** 应用启动入口。 */
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { createApp, watch } from 'vue'

import '@fontsource-variable/manrope'
import '@fontsource-variable/fraunces'
import '@fontsource/anton/400.css'
import '@fontsource/bebas-neue/400.css'
import '@fontsource/space-grotesk/400.css'
import '@fontsource/space-grotesk/700.css'
import '@fontsource/libre-baskerville/400.css'
import '@fontsource/libre-baskerville/700.css'
import '@fontsource/dm-serif-display/400.css'
import '@fontsource/caveat/400.css'
import '@fontsource/caveat/700.css'
import '@fontsource/playfair-display/400.css'
import '@fontsource/playfair-display/700.css'
import '@fontsource/playfair-display/900.css'
import 'vue-sonner/style.css'
import '@/assets/styles/main.css'

import App from './App.vue'
import i18n from './i18n'
import router from './router'
import { pinia } from './stores'

/**
 * 初始化并挂载 Vue 应用。
 */
async function bootstrap(): Promise<void> {
  const mocksEnabled =
    import.meta.env.VITE_ENABLE_MOCKS !== 'false' &&
    (import.meta.env.DEV || import.meta.env.VITE_ENABLE_MOCKS === 'true')

  if (mocksEnabled) {
    const { worker } = await import('@/mocks/browser')
    await worker.start({ onUnhandledFrame: 'bypass' })
  }

  const app = createApp(App)
  app.use(pinia)
  app.use(i18n)
  app.use(router)
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry: 1,
      },
    },
  })
  app.use(VueQueryPlugin, { queryClient })
  watch(
    () => i18n.global.locale.value,
    () => {
      void queryClient.invalidateQueries()
    },
  )
  app.mount('#app')
}

void bootstrap()
