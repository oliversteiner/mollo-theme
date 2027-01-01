import { defineConfig, devices } from '@playwright/test'
import { current, versions } from './scripts/versions.mjs'

const port = 5190 + versions.indexOf(current)

export default defineConfig({
  testDir: 'tests',
  outputDir: `test-results/${current}`,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: { baseURL: `http://localhost:${port}` },
  webServer: { command: `npx vite preview --port ${port} --strictPort`, url: `http://localhost:${port}`, reuseExistingServer: false },
  projects: [
    { name: 'chromium', use: devices['Desktop Chrome'], testIgnore: 'touch.spec.js' },
    // The other engines only prove that the theme works there; pictures and measurements come from one engine.
    { name: 'webkit', use: devices['Desktop Safari'], testMatch: 'engines.spec.js' },
    { name: 'firefox', use: devices['Desktop Firefox'], testMatch: 'engines.spec.js' },
    // Touch: WebKit with the measures of an iPad, wider than the limit for narrow pages in both positions, and of an iPhone
    { name: 'ipad-portrait', use: devices['iPad Pro 11'], testMatch: 'touch.spec.js' },
    { name: 'ipad-landscape', use: devices['iPad Pro 11 landscape'], testMatch: 'touch.spec.js' },
    { name: 'iphone', use: devices['iPhone 15'], testMatch: 'touch.spec.js' }
  ]
})
