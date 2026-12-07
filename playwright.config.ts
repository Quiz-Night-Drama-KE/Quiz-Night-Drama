import { defineConfig, devices } from "@playwright/test";

// Stop `pnpm dev` first, or set E2E_PORT (e.g. 3100): a server already on the port is reused
// instead of a production build.
const PORT = Number(process.env.E2E_PORT ?? 3000);

// Picks up E2E_HOST_EMAIL / E2E_HOST_PASSWORD from .env when it exists (CI sets them directly).
try {
  process.loadEnvFile(".env");
} catch {}

/**
 * End-to-end tests against a production build of the app. In CI they use the separate
 * quiz-night-test Supabase project (the GitHub "e2e" environment), never production.
 * Locally they use whichever project .env points at. They log in as a dedicated test host
 * (E2E_HOST_EMAIL / E2E_HOST_PASSWORD), whose own organization keeps test data apart.
 */
export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 180_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Uses the Chrome already installed on the machine, so no browser download is needed.
    channel: "chrome",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chrome", use: { ...devices["Desktop Chrome"], channel: "chrome" } }],
  webServer: {
    command: `pnpm build && pnpm start --port ${PORT}`,
    url: `http://localhost:${PORT}/login`,
    timeout: 300_000,
    reuseExistingServer: !process.env.CI,
  },
});
