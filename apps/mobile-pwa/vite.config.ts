import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['assets/logo/*.png', 'assets/police/*.woff2'],
      manifest: {
        name: 'ByGagoos Ride',
        short_name: 'ByGagoos Ride',
        description: "L'application des chauffeurs et livreurs ByGagoos",
        lang: 'fr',
        theme_color: '#13302A',
        background_color: '#13302A',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          { src: 'assets/logo/icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'assets/logo/icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'assets/logo/icone-masque-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      }
    })
  ],
  server: { port: 5176 }
})
