import { fileURLToPath, URL } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import vueDevTools from 'vite-plugin-vue-devtools'

export default defineConfig(({ mode }) => ({
  plugins: [vue(), tailwindcss(), vueDevTools()],
  define: {
    __HASH_ROUTER__: JSON.stringify(mode === 'hash-router'),
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
  },
  build: {
    target: 'es2022',
    // OpenCV.js is a single lazy ~10 MB chunk used only by /outline.
    chunkSizeWarningLimit: 11_000,
    rollupOptions: {
      onwarn(warning, warn) {
        // OpenCV.js keeps Emscripten Node fallbacks for fs/path/crypto.
        // They are never reached in the browser build.
        if (
          warning.message.includes('has been externalized for browser compatibility') &&
          /Module "(fs|path|crypto)" has been externalized/.test(warning.message)
        ) {
          return
        }
        warn(warning)
      },
    },
  },
}))
