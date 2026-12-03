import { defineConfig, devices } from "@playwright/test";
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd()); // same .env.local the build used (admin specs need Supabase keys)

const PORT = 3100;
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: 3, // admin specs sign in and hit Supabase (Sydney); more parallelism just queues requests
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  expect: { timeout: 10_000 }, // real Supabase round trips (Sydney) under parallel load
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testIgnore: /(admin|ui)\.spec/ /* viewport sweep sets its own sizes */ },
  ],
  // Runs against the production build (`npm run test:e2e` builds first). Sample data when Supabase env is empty.
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    env: { LEAD_RATE_LIMIT: "1000" },
  },
});
