import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI
    ? [['github'], ['json', { outputFile: 'results.json' }], ['html', { open: 'never' }]]
    : [['list', 'html']],
  use: {
    baseURL: 'http://localhost:61570',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'pnpm dev',
    url: 'http://localhost:61570',
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
  tsconfig: './tsconfig.e2e.json',
});
