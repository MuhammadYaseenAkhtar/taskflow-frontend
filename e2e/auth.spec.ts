import { test, expect } from "@playwright/test";
import { SELECTORS, DEMO_EMAIL, DEMO_PASSWORD } from "./helpers";

test.describe("Authentication", () => {
  test.describe("Login", () => {
    test("demo one-click login lands on dashboard with welcome message", async ({
      page,
    }) => {
      await test.step("Navigate to login page", async () => {
        await page.goto("/auth/login");
        // Login page has mobile + desktop h1 — use getByRole to avoid strict mode
        await expect(
          page.getByRole("heading", { name: /Welcome back/ }),
        ).toBeVisible();
      });

      await test.step("Click the Fill & log in demo button", async () => {
        const demoButton = page.locator(SELECTORS.login.demoButton);
        await expect(demoButton).toBeVisible();
        await demoButton.click();
      });

      await test.step("Redirected to dashboard with welcome message", async () => {
        await page.waitForURL("**/dashboard", { timeout: 15_000 });
        await expect(page.locator(SELECTORS.dashboard.heading)).toContainText(
          "Welcome back",
        );
      });

      await test.step("User email is shown on dashboard", async () => {
        await expect(page.getByText(DEMO_EMAIL)).toBeVisible();
      });
    });

    test("manual login with keyboard input works", async ({ page }) => {
      await test.step("Navigate to login page", async () => {
        await page.goto("/auth/login");
      });

      await test.step("Type credentials manually", async () => {
        await page.fill(SELECTORS.login.emailInput, DEMO_EMAIL);
        await page.fill(SELECTORS.login.passwordInput, DEMO_PASSWORD);
      });

      await test.step("Submit the form", async () => {
        await page.click(SELECTORS.login.submitButton);
      });

      await test.step("Redirected to dashboard", async () => {
        await page.waitForURL("**/dashboard", { timeout: 15_000 });
        await expect(page.locator(SELECTORS.dashboard.heading)).toContainText(
          "Welcome back",
        );
      });
    });

    test("invalid credentials show error message", async ({ page }) => {
      await test.step("Navigate to login page with fresh state", async () => {
        await page.goto("/auth/login");
        // Reload to clear any stale form state from previous tests
        await page.reload();
        await page.waitForSelector(SELECTORS.login.emailInput);
      });

      await test.step("Type wrong credentials", async () => {
        await page.fill(SELECTORS.login.emailInput, "wrong@example.com");
        await page.fill(SELECTORS.login.passwordInput, "wrongpassword");
      });

      await test.step("Submit the form", async () => {
        await page.click(SELECTORS.login.submitButton);
      });

      await test.step("Error message appears", async () => {
        await expect(page.locator(SELECTORS.login.errorMessage)).toContainText(
          "Invalid email or password",
        );
      });

      await test.step("Still on login page (not redirected)", async () => {
        await expect(
          page.getByRole("heading", { name: /Welcome back/ }),
        ).toBeVisible();
      });
    });
  });
});
