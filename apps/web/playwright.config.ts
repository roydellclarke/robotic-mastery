import { defineConfig } from "@playwright/test";
const port = Number(process.env.ACADEMY_E2E_PORT || 3100);
if (!Number.isInteger(port) || port < 1024 || port > 65535)
  throw new Error("ACADEMY_E2E_PORT must be an integer from 1024 to 65535");
const baseURL = `http://127.0.0.1:${port}`;
export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL, headless: true },
  webServer: {
    command: `npm run dev -- --port ${port}`,
    url: baseURL,
    reuseExistingServer: false,
  },
  workers: 1,
});
