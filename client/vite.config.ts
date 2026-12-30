import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: { input: ['index.html', 'music.html', 'video.html'] },
  },
  server: {
    // "app" is the Express service in compose.yaml
    proxy: { '/download': 'http://app:8000' },
  },
});
