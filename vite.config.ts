import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath } from 'node:url'

import pkg from './package.json' with { type: 'json' }

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  // Le temps réel Supabase n'est pas utilisé : remplacé par un module vide pour alléger le premier chargement.
  resolve: { alias: [{ find: /^@supabase\/realtime-js$/, replacement: fileURLToPath(new URL('./src/lib/realtimeStub.ts', import.meta.url)) }] },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/favicon.svg'],
      manifest: {
        name: 'Smart Dakar',
        short_name: 'Smart Dakar',
        description: 'Le guide pratique de Dakar : services, lieux, transports.',
        lang: 'fr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#00853f',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // La nouvelle version prend la main dès qu'elle est téléchargée (y compris sur les téléphones restés sur une ancienne version) ;
        // la page se recharge alors d'elle-même, sauf pendant une saisie (voir lib/swRegister.ts).
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: ['flags/**'], // 245 drapeaux : chargés à la demande puis gardés en cache, pas pré-chargés
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/flags/'),
            handler: 'CacheFirst',
            options: { cacheName: 'flags', expiration: { maxEntries: 260, maxAgeSeconds: 60 * 60 * 24 * 365 }, cacheableResponse: { statuses: [200] } },
          },
          {
            // Tuiles de carte : cache borné, jamais présenté comme « temps réel ».
            urlPattern: /^https:\/\/[abc]\.tile\.openstreetmap\.org\/.*/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'osm-tiles',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 7 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Données de l'annuaire : réseau d'abord, repli sur le cache hors ligne.
            urlPattern: ({ url }) => url.pathname.startsWith('/rest/v1/'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-directory',
              networkTimeoutSeconds: 5,
              expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 * 3 },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
    }),
  ],
  build: { sourcemap: false, chunkSizeWarningLimit: 700 },
})
