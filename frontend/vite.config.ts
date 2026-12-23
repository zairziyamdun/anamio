import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

const proxy = { '/api': 'http://127.0.0.1:3000' };

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // Без автообновления: перезагрузка не должна прервать заполнение анкеты
      registerType: 'prompt',
      manifest: {
        name: 'Anamio — анкета перед приёмом',
        short_name: 'Anamio',
        lang: 'ru',
        display: 'standalone',
        background_color: '#f5f6f2',
        theme_color: '#28574b',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      // Ответы API содержат медицинские данные: service worker их не кеширует
      workbox: { navigateFallbackDenylist: [/^\/api\//] },
    }),
  ],
  server: { proxy },
  preview: { proxy },
  test: { environment: 'jsdom' },
});
