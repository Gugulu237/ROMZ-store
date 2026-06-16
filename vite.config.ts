import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        // Cache the app shell and all routes
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/api\//],

        // Don't let workbox try to precache huge video files
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024, // 5MB

        runtimeCaching: [
          // Local images & videos — cache first, serve instantly on repeat visits
          {
            urlPattern: /\/fassests\/.*\.(jpeg|jpg|png|webp|mp4)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'romz-media',
              expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          // Other local assets (assets/ folder)
          {
            urlPattern: /\/assets\/.*\.(jpeg|jpg|png|webp|svg|mp4)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'romz-assets',
              expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          // Google Fonts — cache first
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          // Google Maps tiles & API — network first, fall back to cache
          {
            urlPattern: /^https:\/\/maps\.(googleapis|gstatic)\.com\//,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'google-maps',
              expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 * 7 },
              cacheableResponse: { statuses: [0, 200] },
              networkTimeoutSeconds: 5,
            },
          },
        ],
      },

      manifest: {
        name: 'ROMZ — Ice Cream & Gelato Bamenda',
        short_name: 'ROMZ',
        description: "Bamenda's favourite artisan ice cream, gelato & fast food. Order for delivery or takeaway.",
        theme_color: '#BE112C',
        background_color: '#ffffff',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/favicon.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/favicon.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: '/favicon.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
  server: {
    port: 2017,
    strictPort: true,
    open: true,
    host: true,
  },
})
