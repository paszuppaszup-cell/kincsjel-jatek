// KINCSJEL — Playwright config for the smoke tests (#93).
// Serves the static site with `python -m http.server` on port 5503 unless a
// BASE_URL is provided (e.g. to run against the deployed GitHub Pages site).

import { defineConfig, devices } from '@playwright/test';

const BASE_URL = process.env.BASE_URL || 'http://localhost:5503';

export default defineConfig({
  testDir: './tests',
  timeout: 30000,
  expect: { timeout: 10000 },
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['iPhone 13'] } },
  ],
  // Only auto-start a local server when testing localhost.
  webServer: process.env.BASE_URL ? undefined : {
    command: 'python -m http.server 5503',
    port: 5503,
    reuseExistingServer: true,
  },
});
