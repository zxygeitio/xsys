#!/usr/bin/env node
/**
 * scripts/analyze.mjs
 *
 * Build the production bundle with ANALYZE=true so that
 * rollup-plugin-visualizer emits dist/stats.html. We invoke Vite
 * programmatically instead of shelling out so we can forward the env
 * var without depending on cross-env (which is Windows-unfriendly).
 */
import { build } from 'vite';

process.env.ANALYZE = 'true';

await build({
  configFile: './vite.config.js',
  logLevel: 'info',
});
