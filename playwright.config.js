import { defineConfig } from "@playwright/test";

const port = process.env.PORT || 4180;

// Set PW_CHANNEL=msedge or PW_CHANNEL=chrome to use an installed browser.
export default defineConfig({
  testDir: "test",
  fullyParallel: true,
  use: { baseURL: `http://localhost:${port}`, channel: process.env.PW_CHANNEL || undefined },
  webServer: { command: `node tools/serve.mjs ${port}`, url: `http://localhost:${port}`, reuseExistingServer: false },
});
