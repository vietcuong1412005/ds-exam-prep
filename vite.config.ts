import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    // Hai trang tách riêng: Study Hub và phân hệ Piano ở /piano/
    rollupOptions: { input: ['index.html', 'piano/index.html'] },
  },
});
