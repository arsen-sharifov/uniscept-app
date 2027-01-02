import { defineConfig, devices, type ReporterDescription } from '@playwright/test';

const isCi = !!process.env.GITHUB_ACTIONS;
const mobileCases = /cases[\\/]mobile[\\/]/;
const iphoneTag = /@iphone/;
const port = 3000;
const baseURL = `http://localhost:${port}`;
const reporters: ReporterDescription[] = [['list'], ['html', { open: 'never', outputFolder: 'artifacts/e2e/report' }]];

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'artifacts/e2e/results',
  globalSetup: './tests/e2e/globalSetup.ts',
  fullyParallel: true,
  forbidOnly: isCi,
  retries: isCi ? 2 : 0,
  workers: 4,
  timeout: 60_000,
  reporter: isCi ? [...reporters, ['github']] : reporters,
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    locale: 'en-US',
    timezoneId: 'UTC',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: mobileCases,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'android',
      testMatch: mobileCases,
      use: { ...devices['Pixel 7'], viewport: { width: 360, height: 640 } },
    },
    {
      name: 'iphone',
      testMatch: mobileCases,
      grep: iphoneTag,
      use: devices['iPhone 15'],
    },
  ],
  webServer: {
    command: isCi ? `pnpm start --port ${port}` : `pnpm dev --port ${port}`,
    url: baseURL,
    reuseExistingServer: !isCi,
    timeout: 180_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
