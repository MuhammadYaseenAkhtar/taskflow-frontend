import { defineConfig } from "@playwright/test";

/**
 * E2E test configuration for TaskFlow.
 *
 * Tests run against the production deployment. An uptime cron keeps
 * the Render backend warm, so cold starts are not a concern.
 *
 * Credentials are drawn from the seeded demo account.
 *
 * @see https://playwright.dev/docs/test-configuration
 */

export default defineConfig({
  testDir: ".",
  testMatch: "*.spec.ts",

  /* Fail the build on CI if you leave test.only in the source */
  forbidOnly: !!process.env.CI,

  /* Retry once to handle intermittent backend slowness and rate limiting on
   * Render free tier. Applies both locally and on CI. */
  retries: 1,

  /*
   * Workers control how many test files run in parallel.
   *
   * All modes use 1 worker because:
   * - The password-change test logs in/out 4-5 times per run, exhausting the
   *   Render backend's login rate limit. With 2+ workers, sibling tests
   *   (workspace CRUD, invite) fail at login because the rate limit is gone.
   * - 1 worker guarantees each login attempt has the full rate-limit window
   *   to itself.
   * - Total run time is ~3 minutes (14 tests × ~12s avg), acceptable for CI.
   *
   * An extra benefit: headed mode never opens more than one window.
   */
  workers: 1,

  /* Report results */
  reporter: process.env.CI
    ? [["github"], ["html", { outputFolder: "playwright-report" }]]
    : "list",

  /* Shared settings for all projects */
  use: {
    /* Base URL for all page.goto() calls */
    baseURL: "https://taskflow-yaseen.vercel.app",

    /* Collect trace on failure for debugging */
    trace: "retain-on-failure",

    /* Capture screenshot on failure */
    screenshot: "only-on-failure",
  },

  projects: [
    {
      name: "chromium",
      use: {
        browserName: "chromium",

        /* Viewport matches a standard laptop */
        viewport: { width: 1280, height: 800 },
      },
    },
  ],
});
