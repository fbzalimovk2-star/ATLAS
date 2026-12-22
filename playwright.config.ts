import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  workers: 3,
  fullyParallel: true,
  timeout: 90000,
  use: {
    baseURL: "http://127.0.0.1:4173",
    viewport: { width: 1440, height: 960 },
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run preview",
    url: "http://127.0.0.1:4173/",
    reuseExistingServer: true,
  },
});
