import { resolve } from "node:path";
import { defineConfig, devices } from "@playwright/test";

process.env.PLAYWRIGHT_BROWSERS_PATH ??= resolve(
  __dirname,
  ".local/playwright-browsers",
);

const port = 3100;
const baseURL = `http://127.0.0.1:${port}`;
const server =
  process.env.CI || process.env.OOP_TEST_SERVER === "production"
    ? "start"
    : "dev";
const layoutChecks = ["**/responsive.spec.ts", "**/assets.spec.ts"];
const desktop = {
  ...devices["Desktop Chrome"],
  channel: process.env.CI ? "chromium" : "chrome",
  viewport: { width: 1440, height: 900 },
};

export default defineConfig({
  testDir: "./tests/e2e",
  outputDir: ".local/playwright/results",
  workers: 1,
  forbidOnly: true,
  retries: 0,
  failOnFlakyTests: true,
  updateSnapshots: "none",
  reporter: [
    ["list"],
    ["html", { outputFolder: ".local/playwright/report", open: "never" }],
  ],
  use: {
    baseURL,
    colorScheme: "light",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    video: "off",
  },
  projects: [
    { name: "chromium", use: desktop },
    {
      name: "chromium-retina",
      testMatch: layoutChecks,
      use: { ...desktop, deviceScaleFactor: 2 },
    },
    {
      name: "chromium-large",
      testMatch: layoutChecks,
      use: { ...desktop, viewport: { width: 1920, height: 1080 } },
    },
    {
      name: "chromium-tablet",
      testMatch: layoutChecks,
      use: {
        ...desktop,
        viewport: { width: 768, height: 1024 },
        hasTouch: true,
        deviceScaleFactor: 2,
      },
    },
    {
      name: "chromium-mobile",
      testMatch: [...layoutChecks, "**/navigation.spec.ts"],
      use: {
        ...desktop,
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 2,
      },
    },
    {
      name: "chromium-small-mobile",
      testMatch: "**/responsive.spec.ts",
      use: {
        ...desktop,
        viewport: { width: 375, height: 812 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: "chromium-reduced",
      testMatch: "**/responsive.spec.ts",
      use: { ...desktop, reducedMotion: "reduce" },
    },
    {
      name: "webkit",
      testMatch: [
        ...layoutChecks,
        "**/commerce.spec.ts",
        "**/editorial.spec.ts",
        "**/navigation.spec.ts",
        "**/glass-reveal.spec.ts",
      ],
      use: {
        ...devices["Desktop Safari"],
        viewport: desktop.viewport,
      },
    },
    {
      name: "visual-chromium",
      testDir: "./tests/visual",
      snapshotPathTemplate: `{testDir}/__snapshots__/{projectName}/{platform}-${process.arch}/{testFileName}/{arg}{ext}`,
      use: { ...desktop, reducedMotion: "reduce" },
    },
  ],
  webServer: {
    command: `npm run ${server} -- --port ${port}`,
    url: baseURL,
    env: { NEXT_TELEMETRY_DISABLED: "1" },
    reuseExistingServer: false,
    timeout: 60_000,
    gracefulShutdown: { signal: "SIGTERM", timeout: 3_000 },
  },
});
