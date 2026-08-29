import { defineConfig } from 'vite';

/**
 * Vite config for OMEGA PROTOCOL.
 *
 * Notes:
 *  - build.sourcemap is 'hidden': .map files are emitted for internal
 *    telemetry/Sentry symbolication, but no sourceMappingURL comment is
 *    appended to the built bundles, so end users cannot inspect source via
 *    devtools.
 *  - rollup-plugin-visualizer is opt-in: only enabled when ANALYZE=true
 *    is passed via scripts/analyze.mjs. The plugin is imported lazily so
 *    regular `vite build` does not require it to be installed.
 *  - manualChunks splits the bundle into engine / puzzles / ui / audio so
 *    that puzzle code or UI tweaks don't invalidate the engine cache.
 *    `Game.js` is intentionally NOT classified into `engine` because it
 *    pulls in ui / puzzles / audio / dialogue; letting it fall through
 *    into the default chunk avoids circular references.
 *  - assetFileNames embeds a content hash in asset filenames so the
 *    browser can keep them cached indefinitely; index.html stays
 *    hashless so the entry HTML can be rewritten by Vite on every build.
 */
export default defineConfig(async () => {
  const plugins = [];
  if (process.env.ANALYZE === 'true') {
    const { visualizer } = await import('rollup-plugin-visualizer');
    plugins.push(
      visualizer({
        filename: 'dist/stats.html',
        gzipSize: true,
        brotliSize: true,
        template: 'treemap',
      }),
    );
  }

  return {
    root: '.',
    base: './',
    build: {
      outDir: 'dist',
      target: 'es2020',
      minify: 'esbuild',
      sourcemap: 'hidden',
      assetsInlineLimit: 4096,
      rollupOptions: {
        output: {
          manualChunks(id) {
            // Game.js is the integration entry — leave it in the default
            // chunk so its dependencies (ui/puzzles/audio/dialogue) can
            // be split without creating circular chunks.
            if (id.endsWith('/src/game/core/Game.js')) return undefined;
            if (id.includes('/src/game/core/') || id.includes('/src/utils/')) return 'engine';
            if (id.includes('/src/game/puzzles/')) return 'puzzles';
            if (id.includes('/src/game/ui/')) return 'ui';
            if (id.includes('/src/game/audio/')) return 'audio';
            return undefined;
          },
          assetFileNames: 'assets/[name]-[hash][extname]',
          chunkFileNames: 'assets/[name]-[hash].js',
        },
      },
    },
    plugins,
    server: {
      port: 3000,
      open: true,
    },
  };
});
