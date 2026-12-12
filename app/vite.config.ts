import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'SignSetu',
        short_name: 'SignSetu',
        description: 'Learn everyday Indian Sign Language with feedback on every sign.',
        theme_color: '#FBF6EE',
        background_color: '#F5E4D3',
        display: 'standalone',
        start_url: '/',
        icons: [{ src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2}'],
        globIgnores: ['references/**'],
        // sign references (hundreds of JSON files) are cached as they are used, not upfront
        runtimeCaching: [
          {
            // the sign lists change whenever new references are merged in, so always try the network first
            urlPattern: ({ url }) => url.pathname.endsWith('/references/index.json') || url.pathname.endsWith('/references/static/index.json'),
            handler: 'NetworkFirst',
            options: { cacheName: 'sign-index' },
          },
          {
            urlPattern: ({ url }) => url.pathname.includes('/references/'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'sign-references', expiration: { maxEntries: 600 } },
          },
          {
            urlPattern: ({ url }) => url.hostname === 'storage.googleapis.com',
            handler: 'CacheFirst',
            options: { cacheName: 'mediapipe-model', expiration: { maxEntries: 2 } },
          },
        ],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
})
