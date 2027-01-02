import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    // Ba trang tách riêng: Study Hub, Piano ở /piano/ và Guitar ở /guitar/
    rollupOptions: { input: ['index.html', 'piano/index.html', 'guitar/index.html'] },
  },
});
