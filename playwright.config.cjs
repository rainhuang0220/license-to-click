const { defineConfig } = require('@playwright/test');
module.exports = defineConfig({
  testDir: 'tests',
  testMatch: /.*\.spec\.cjs$/,
  use: { reducedMotion: 'reduce', locale: 'en-US', acceptDownloads: true },
  reporter: 'list',
  workers: 2,
  projects: [
    {
      name: 'desktop',
      use: {
        browserName: 'chromium',
        channel: process.env.LTC_CHROME || 'chromium',
        viewport: { width: 1360, height: 850 },
      },
    },
    {
      name: 'phone',
      use: {
        browserName: 'webkit',
        viewport: { width: 375, height: 812 },
        hasTouch: true,
        isMobile: true,
      },
    },
  ],
});
