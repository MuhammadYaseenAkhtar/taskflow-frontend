import { test } from "@playwright/test";
import { loginAsDemo, cleanupE2EData } from "./helpers";

/**
 * One-time cleanup script.
 *
 * Run this to delete all workspaces created by E2E tests
 * (workspaces whose name starts with "E2E").
 *
 * Usage: npx playwright test e2e/cleanup.spec.ts --config=e2e/playwright.config.ts
 */
test("delete all E2E test workspaces from the demo account", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await loginAsDemo(page);
  await cleanupE2EData(page);
});
