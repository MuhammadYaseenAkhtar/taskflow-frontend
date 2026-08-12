import { test, expect } from "@playwright/test";
import {
  loginAsDemo,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  restoreDemoPassword,
} from "./helpers";

test.describe("Settings", () => {
  test.describe("Profile", () => {
    test("update profile name persists after reload", async ({ page }) => {
      await loginAsDemo(page);

      await page.goto("/settings");
      await page.waitForURL("**/settings");

      const nameInput = page.locator("#settings-name");
      await nameInput.waitFor({ state: "visible", timeout: 10_000 });

      const currentName = await nameInput.inputValue();
      const newName = currentName.endsWith(" test")
        ? currentName.replace(" test", "")
        : `${currentName} test`;

      await nameInput.fill(newName);

      const saveButton = page.locator("button", { hasText: "Save changes" });
      await expect(saveButton).toBeEnabled();
      await saveButton.click();

      // Wait for the save to settle — success toast or an error message
      const successToast = page.getByText("Profile updated");
      const errorMessage = page.locator(".text-destructive").first();
      await Promise.race([
        successToast.waitFor({ state: "visible", timeout: 5_000 }),
        errorMessage.waitFor({ state: "visible", timeout: 5_000 }),
      ]).catch(() => {});

      const hasError = await errorMessage.isVisible().catch(() => false);
      if (hasError) {
        const errorText = await errorMessage.textContent();
        // Log what the error is so we can see it in test output
        console.error(`Profile update error: ${errorText}`);
      }

      // Refresh to verify persistence
      await page.reload();
      await page.waitForURL("**/settings");
      await page
        .locator("#settings-name")
        .waitFor({ state: "visible", timeout: 10_000 });

      const persistedName = await page.locator("#settings-name").inputValue();

      if (persistedName !== currentName) {
        // Name was updated — restore it
        await page.locator("#settings-name").fill(currentName);
        await page.locator("button", { hasText: "Save changes" }).click();
        await page.waitForTimeout(2_000);
      }

      expect(persistedName).toBe(newName);
    });
  });

  test.describe("Password", () => {
    /* Restore the demo password after every password test — the change-flow
     * test mutates it, and if any step fails midway the account is left
     * with a wrong password. This runs even on test failure. */
    test.afterEach(async () => {
      await restoreDemoPassword();
    });

    test("wrong old password shows error message", async ({ page }) => {
      await loginAsDemo(page);

      await page.goto("/settings");
      await page.waitForURL("**/settings");
      await page
        .locator("#settings-name")
        .waitFor({ state: "visible", timeout: 10_000 });

      const passwordTab = page.locator("button", { hasText: "Password" }).first();
      await passwordTab.click();

      const oldPasswordInput = page.locator("#settings-old-password");
      await oldPasswordInput.waitFor({ state: "visible", timeout: 5_000 });

      await oldPasswordInput.fill("wrong-password-123");
      await page.locator("#settings-new-password").fill("NewPassword123!");
      await page.locator("#settings-confirm-password").fill("NewPassword123!");

      const updateButton = page.locator("button", {
        hasText: "Update password",
      });
      await expect(updateButton).toBeEnabled();
      await updateButton.click();

      await expect(
        page.getByText("Current password is incorrect"),
      ).toBeVisible({ timeout: 10_000 });
    });

    test("change password successfully, login with new password, then revert", async ({
      page,
    }) => {
      const newPassword = "TempPass123!";
      const originalPassword = DEMO_PASSWORD;

      await loginAsDemo(page);

      await page.goto("/settings");
      await page.waitForURL("**/settings");
      await page
        .locator("#settings-name")
        .waitFor({ state: "visible", timeout: 10_000 });

      await page
        .locator("button", { hasText: "Password" })
        .first()
        .click();
      await page
        .locator("#settings-old-password")
        .waitFor({ state: "visible", timeout: 5_000 });

      await page.locator("#settings-old-password").fill(originalPassword);
      await page.locator("#settings-new-password").fill(newPassword);
      await page.locator("#settings-confirm-password").fill(newPassword);

      await page.locator("button", { hasText: "Update password" }).click();
      await page.waitForURL("**/auth/login", { timeout: 15_000 });

      // Login with the new password
      await page.goto("/auth/login");
      await page.waitForURL("**/auth/login");
      await page.locator("#email").fill(DEMO_EMAIL);
      await page.locator("#password").fill(newPassword);
      await page
        .locator('button[type="submit"]:has-text("Log in")')
        .click();
      await page.waitForURL("**/dashboard", { timeout: 15_000 });

      // Change the password back to the original
      await page.goto("/settings");
      await page.waitForURL("**/settings");
      await page
        .locator("#settings-name")
        .waitFor({ state: "visible", timeout: 10_000 });

      await page
        .locator("button", { hasText: "Password" })
        .first()
        .click();
      await page
        .locator("#settings-old-password")
        .waitFor({ state: "visible", timeout: 5_000 });

      await page.locator("#settings-old-password").fill(newPassword);
      await page.locator("#settings-new-password").fill(originalPassword);
      await page.locator("#settings-confirm-password").fill(originalPassword);
      await page.locator("button", { hasText: "Update password" }).click();
      await page.waitForURL("**/auth/login", { timeout: 15_000 });

      // Verify we can login with the original password
      await page.goto("/auth/login");
      await page.waitForURL("**/auth/login");
      await page.locator("#email").fill(DEMO_EMAIL);
      await page.locator("#password").fill(originalPassword);
      await page
        .locator('button[type="submit"]:has-text("Log in")')
        .click();
      await page.waitForURL("**/dashboard", { timeout: 15_000 });
      await expect(page.getByText(/Welcome back/)).toBeVisible();
    });
  });
});
