import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import { current } from './scripts/versions.mjs'

export default defineConfig({
  root: 'example',
  base: './',
  resolve: {
    alias: { '@awesome.me/webawesome': fileURLToPath(new URL(`node_modules/webawesome-${current}`, import.meta.url)) }
  },
  define: { __WA_VERSION__: JSON.stringify(current) },
  // One cache per version, otherwise the server mixes them
  cacheDir: `../node_modules/.vite-${current}`,
  build: { outDir: `../dist/${current}`, emptyOutDir: true, target: 'esnext', assetsInlineLimit: 0, cssMinify: false },
  server: { port: 5180, fs: { allow: ['..'] } }
})
