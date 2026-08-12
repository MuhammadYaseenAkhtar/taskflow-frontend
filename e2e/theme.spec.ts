import { test, expect } from "@playwright/test";
import { loginAsDemo } from "./helpers";

const STORAGE_KEY = "vite-ui-theme";

/** Theme toggle cycle: dark → light → system → dark */
const NEXT_THEME: Record<string, string> = {
  dark: "light",
  light: "system",
  system: "dark",
};

test.describe("Theme persistence", () => {
  test("toggle theme persists through page reload", async ({ page }) => {
    await loginAsDemo(page);

    await page.goto("/dashboard");
    await page.waitForURL("**/dashboard");

    // Read current theme from localStorage
    const currentTheme: string = await page.evaluate((key: string) => {
      return localStorage.getItem(key) ?? "system";
    }, STORAGE_KEY);

    const expectedTheme = NEXT_THEME[currentTheme] ?? "dark";

    // Click the theme toggle
    const themeToggle = page.locator('button[aria-label*="theme" i]');
    await expect(themeToggle).toBeVisible({ timeout: 5_000 });
    await themeToggle.click();
    await page.waitForTimeout(500);

    // Verify localStorage was updated
    const afterClick: string = await page.evaluate((key: string) => {
      return localStorage.getItem(key) ?? "system";
    }, STORAGE_KEY);

    expect(afterClick).toBe(expectedTheme);

    // Reload and verify persistence
    await page.reload();
    await page.waitForURL("**/dashboard");
    await page.waitForTimeout(500);

    const persisted: string = await page.evaluate((key: string) => {
      return localStorage.getItem(key) ?? "system";
    }, STORAGE_KEY);

    expect(persisted).toBe(expectedTheme);

    // Restore the original theme
    const toggle2 = page.locator('button[aria-label*="theme" i]');
    for (let i = 0; i < 3; i++) {
      const current: string = await page.evaluate((key: string) => {
        return localStorage.getItem(key) ?? "system";
      }, STORAGE_KEY);
      if (current === currentTheme) break;
      await toggle2.click();
      await page.waitForTimeout(300);
    }
  });
});
