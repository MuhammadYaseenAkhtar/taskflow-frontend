import { type Page, expect } from "@playwright/test";

/* ──────────────────────────────────────────────
 *  Constants
 * ────────────────────────────────────────────── */

/** Demo account credentials from the seeded database. */
export const DEMO_EMAIL = "yaseen@taskflow.dev";
export const DEMO_PASSWORD = "password123";

/* ──────────────────────────────────────────────
 *  Selectors — used across multiple test files
 * ────────────────────────────────────────────── */

export const SELECTORS = {
  login: {
    emailInput: "#email",
    passwordInput: "#password",
    submitButton: 'button[type="submit"]:has-text("Log in")',
    demoButton: 'button:has-text("Fill & log in")',
    errorMessage: ".text-destructive",
  },
  dashboard: {
    heading: "h1",
  },
  settings: {
    nameInput: "#settings-name",
    saveProfileButton: 'button[type="submit"]:has-text("Save changes")',
    updatePasswordButton: 'button[type="submit"]:has-text("Update password")',
  },
} as const;

/* ──────────────────────────────────────────────
 *  Demo login helper
 * ────────────────────────────────────────────── */

/**
 * Log in with the demo account via the "Fill & log in" button.
 */
export async function loginAsDemo(page: Page): Promise<void> {
  await page.goto("/auth/login");
  await page.waitForSelector(SELECTORS.login.emailInput, { timeout: 15_000 });

  const demoButton = page.locator(SELECTORS.login.demoButton);
  if (await demoButton.isVisible()) {
    await demoButton.click();
  } else {
    await page.fill(SELECTORS.login.emailInput, DEMO_EMAIL);
    await page.fill(SELECTORS.login.passwordInput, DEMO_PASSWORD);
    await page.click(SELECTORS.login.submitButton);
  }

  await page.waitForURL("**/dashboard", { timeout: 15_000 });
  await expect(page.locator(SELECTORS.dashboard.heading)).toContainText(
    "Welcome back",
  );
}

/* ──────────────────────────────────────────────
 *  Password restoration
 * ────────────────────────────────────────────── */

/**
 * Fallback password used by the E2E password-change test.
 * If that test fails midway, the account password may be stuck at this value.
 */
export const E2E_TEMP_PASSWORD = "TempPass123!";

/**
 * Verify the demo account password is `DEMO_PASSWORD`, and restore it if a
 * previous test left it changed. Uses direct API calls so it works even when
 * the browser page is in an inconsistent state.
 *
 * Safe to call unconditionally — if `password123` already works, this is a
 * no-op. Only makes the PATCH call if the temp password is accepted.
 */
export async function restoreDemoPassword(): Promise<void> {
  const API = "https://taskflow-api-3574.onrender.com/api/v1";
  const loginPayload = (pw: string) =>
    JSON.stringify({ email: DEMO_EMAIL, password: pw });

  const loginOpts = (pw: string) => ({
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: loginPayload(pw),
  });

  // Step 1 — is the original password already working?
  const originalRes = await fetch(`${API}/auth/login`, loginOpts(DEMO_PASSWORD));
  if (originalRes.ok) {
    return; // nothing to do
  }

  // Step 2 — try the temp password the E2E test uses
  const tempRes = await fetch(`${API}/auth/login`, loginOpts(E2E_TEMP_PASSWORD));
  if (!tempRes.ok) {
    console.warn(
      `restoreDemoPassword: neither original nor temp password works`,
    );
    return;
  }

  // Step 3 — extract all cookies and restore the original password
  const cookieStr = tempRes.headers
    .getSetCookie()
    .map((s) => s.split(";")[0].trim())
    .join("; ");

  const patchRes = await fetch(`${API}/users/me/password`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookieStr,
    },
    body: JSON.stringify({
      oldPassword: E2E_TEMP_PASSWORD,
      newPassword: DEMO_PASSWORD,
    }),
  });

  if (patchRes.ok) {
    console.log("restoreDemoPassword: restored password123 after failed test");
  } else {
    const body = await patchRes.text();
    console.warn(`restoreDemoPassword: PATCH failed (${patchRes.status}): ${body}`);
  }
}

/* ──────────────────────────────────────────────
 *  Test data cleanup
 * ────────────────────────────────────────────── */

/** Prefix used by workspace tests to identify test data. */
const E2E_WS_PREFIX = "E2E";

/**
 * Delete all workspaces whose name starts with the E2E prefix.
 * Must be called after the page is authenticated (e.g. after `loginAsDemo`).
 *
 * Reads cookies from the browser context via Playwright's CDP (which can read
 * httpOnly cookies), then makes Node.js fetch requests with those cookies.
 * This avoids SameSite cross-origin restrictions that affect page.evaluate().
 */
export async function cleanupE2EData(page: Page): Promise<void> {
  const API = "https://taskflow-api-3574.onrender.com/api/v1";

  // Read all cookies from the browser context (httpOnly cookies included)
  const cookies = await page.context().cookies();
  const cookieStr = cookies.map((c) => `${c.name}=${c.value}`).join("; ");

  const headers: Record<string, string> = {
    Cookie: cookieStr,
    "Content-Type": "application/json",
  };

  // Fetch all workspaces
  const listRes = await fetch(`${API}/workspaces`, { headers });
  if (!listRes.ok) {
    console.warn(`Cleanup: failed to fetch workspaces (${listRes.status})`);
    return;
  }

  const listBody = (await listRes.json()) as {
    data?: Array<{ id: string; name: string }>;
  };
  const workspaces = listBody.data ?? [];

  let deleted = 0;
  for (const ws of workspaces) {
    if (ws.name.startsWith(E2E_WS_PREFIX)) {
      const delRes = await fetch(`${API}/workspaces/${ws.id}`, {
        method: "DELETE",
        headers,
      });
      if (delRes.ok) deleted++;
    }
  }

  if (deleted > 0) {
    console.log(`Cleanup: deleted ${deleted} E2E workspace(s)`);
  }
}
