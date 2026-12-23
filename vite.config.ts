import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      manifest: {
        id: '/',
        name: 'ค่าไฟบ้าน',
        short_name: 'ค่าไฟบ้าน',
        description: 'บันทึกและเปรียบเทียบค่าไฟรายเดือน',
        lang: 'th',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        theme_color: '#f7f7fc',
        background_color: '#f7f7fc',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,woff2}'],
      },
    }),
  ],
})
