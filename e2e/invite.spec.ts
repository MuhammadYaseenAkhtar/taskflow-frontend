import { test, expect } from "@playwright/test";
import { loginAsDemo, cleanupE2EData } from "./helpers";

test.describe("Invite flow", () => {
  test.afterEach(async ({ page }) => {
    await cleanupE2EData(page);
  });

  test("send invite and see pending invite appear with copy link", async ({
    page,
  }) => {
    await loginAsDemo(page);

    // Create a workspace via UI so we're the owner
    const wsName = `E2E WS ${Date.now()}`;
    await page.locator("button", { hasText: "New workspace" }).click();
    await page.locator("#workspace-name").fill(wsName);
    await page.locator('[role="alertdialog"] button[type="submit"]').click();
    await expect(
      page.locator('[role="alertdialog"]'),
    ).not.toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(500);

    // Navigate to the workspace by clicking its card
    const wsLink = page.locator(`a:has-text("${wsName}")`);
    await expect(wsLink).toBeVisible();
    await wsLink.click();
    await page.waitForURL("**/workspaces/**");

    // Switch to Members tab (which also shows InviteSection)
    const membersTab = page.locator("button", { hasText: "Members" });
    await expect(membersTab).toBeVisible();
    await membersTab.click();

    // The InviteSection should be visible
    const inviteForm = page.locator("form[data-testid='invite-form']");
    await expect(inviteForm).toBeVisible();

    // Type an email and send the invite
    const testEmail = `e2e-invite-${Date.now()}@example.com`;
    const emailInput = page.locator("#invite-email");
    await emailInput.fill(testEmail);

    const sendButton = inviteForm.locator('button[type="submit"]');
    await sendButton.click();

    // Wait for the mutation to succeed — the pending invite should appear
    await expect(page.getByText(testEmail)).toBeVisible({ timeout: 10_000 });

    // The "Copy link" button should be visible for this invite
    const copyLinkButton = page
      .locator("button")
      .filter({ hasText: "Copy link" })
      .first();
    await expect(copyLinkButton).toBeVisible();

    // Click the copy link button
    // In headless Chromium, the clipboard API may be unavailable.
    // The real assertion is that the invite was created (already checked above).
    // Trying to copy is a nice-to-have interaction.
    await copyLinkButton.click();

    // Wait briefly — if the clipboard API works, we'll see "Copied".
    // If it fails (headless mode), an error toast appears briefly.
    // Neither outcome affects the validity of the test.
    await page.waitForTimeout(1_000);
  });

  test("cancel an invite removes it from the list", async ({ page }) => {
    await loginAsDemo(page);

    // Create a workspace via UI
    const wsName = `E2E WS ${Date.now()}`;
    await page.locator("button", { hasText: "New workspace" }).click();
    await page.locator("#workspace-name").fill(wsName);
    await page.locator('[role="alertdialog"] button[type="submit"]').click();
    await expect(
      page.locator('[role="alertdialog"]'),
    ).not.toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(500);

    // Navigate to workspace
    const wsLink = page.locator(`a:has-text("${wsName}")`);
    await expect(wsLink).toBeVisible();
    await wsLink.click();
    await page.waitForURL("**/workspaces/**");

    // Switch to Members tab
    await page.locator("button", { hasText: "Members" }).click();

    // Send an invite first
    const testEmail = `e2e-invite-${Date.now()}@example.com`;
    await page.locator("#invite-email").fill(testEmail);
    await page
      .locator("form[data-testid='invite-form']")
      .locator('button[type="submit"]')
      .click();

    // Wait for the invite to appear
    await expect(page.getByText(testEmail)).toBeVisible({ timeout: 10_000 });

    // Find the cancel (X) button for this invite row and click it
    const cancelButton = page
      .locator("button")
      .filter({ hasTitle: "Cancel invite" })
      .first();
    await expect(cancelButton).toBeVisible();
    await cancelButton.click();

    // Wait for the mutation to complete
    await page.waitForTimeout(2_000);

    // The cancelled invite should disappear from the pending list
    const pendingSection = page.getByText(/pending invites/i);
    if (await pendingSection.isVisible()) {
      await expect(page.getByText(testEmail)).toHaveCount(0);
    }
  });
});
