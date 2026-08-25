import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  base: './',
  build: {
    outDir: 'dist',
    target: 'es2020',
    minify: 'esbuild',
    sourcemap: true,
    assetsInlineLimit: 4096,
    rollupOptions: {
      output: {
        manualChunks: {
          engine: ['./src/game/core/Game.js'],
          audio: ['./src/game/audio/AudioManager.js'],
        },
      },
    },
  },
  server: {
    port: 3000,
    open: true,
  },
});
