import { test, expect } from "@playwright/test";
import { loginAsDemo, cleanupE2EData } from "./helpers";

test.describe("Workspace CRUD flow", () => {
  test.afterEach(async ({ page }) => {
    await cleanupE2EData(page);
  });

  test("create workspace via UI appears on dashboard", async ({ page }) => {
    await loginAsDemo(page);

    const wsName = `E2E Workspace ${Date.now()}`;

    // Click the first "New workspace" button (the one in the heading)
    await page.locator("button", { hasText: "New workspace" }).first().click();

    // Fill in the name and submit
    await page.locator("#workspace-name").fill(wsName);
    await page.locator('[role="alertdialog"] button[type="submit"]').click();

    // Wait for the dialog to close
    await expect(
      page.locator('[role="alertdialog"]'),
    ).not.toBeVisible({ timeout: 10_000 });

    // Verify workspace appears in the cards list
    await expect(page.getByText(wsName).first()).toBeVisible();
  });

  test("create project inside a workspace is visible on workspace page", async ({
    page,
  }) => {
    await loginAsDemo(page);

    const wsName = `E2E WS ${Date.now()}`;

    // Create workspace via UI
    await page.locator("button", { hasText: "New workspace" }).first().click();
    await page.locator("#workspace-name").fill(wsName);
    await page.locator('[role="alertdialog"] button[type="submit"]').click();
    await expect(
      page.locator('[role="alertdialog"]'),
    ).not.toBeVisible({ timeout: 10_000 });

    // Navigate to workspace via link
    const wsLink = page.locator(`a`).filter({ hasText: wsName });
    await expect(wsLink.first()).toBeVisible({ timeout: 5_000 });
    await wsLink.first().click();
    await page.waitForURL("**/workspaces/**");

    // Switch to Projects tab
    await page.locator("button", { hasText: "Projects" }).click();

    // Create a project
    const projectName = `E2E Project ${Date.now()}`;
    await page.locator("button", { hasText: "New project" }).click();
    await page.locator("#project-name").fill(projectName);
    await page.locator('[role="alertdialog"] button[type="submit"]').click();
    await expect(
      page.locator('[role="alertdialog"]'),
    ).not.toBeVisible({ timeout: 10_000 });

    await expect(page.getByText(projectName).first()).toBeVisible();
  });

  test("create task inside a project is visible on project page", async ({
    page,
  }) => {
    await loginAsDemo(page);

    const wsName = `E2E WS ${Date.now()}`;

    // Create workspace
    await page.locator("button", { hasText: "New workspace" }).first().click();
    await page.locator("#workspace-name").fill(wsName);
    await page.locator('[role="alertdialog"] button[type="submit"]').click();
    await expect(
      page.locator('[role="alertdialog"]'),
    ).not.toBeVisible({ timeout: 10_000 });

    // Navigate to workspace
    const wsLink = page.locator(`a`).filter({ hasText: wsName });
    await expect(wsLink.first()).toBeVisible({ timeout: 5_000 });
    await wsLink.first().click();
    await page.waitForURL("**/workspaces/**");

    // Switch to Projects tab
    await page.locator("button", { hasText: "Projects" }).click();

    // Create a project
    const projectName = `E2E Project ${Date.now()}`;
    await page.locator("button", { hasText: "New project" }).click();
    await page.locator("#project-name").fill(projectName);
    await page.locator('[role="alertdialog"] button[type="submit"]').click();
    await expect(
      page.locator('[role="alertdialog"]'),
    ).not.toBeVisible({ timeout: 10_000 });

    // Navigate to project
    const projectLink = page.locator(`a`).filter({ hasText: projectName });
    await expect(projectLink.first()).toBeVisible({ timeout: 5_000 });
    await projectLink.first().click();
    await page.waitForURL("**/projects/**");

    // Create a task
    const taskTitle = `E2E Task ${Date.now()}`;
    await page.locator("button", { hasText: "Add task" }).click();

    await expect(
      page.locator('[role="alertdialog"]'),
    ).toBeVisible({ timeout: 5_000 });

    await page.locator("#task-title").fill(taskTitle);
    await page.locator('[role="alertdialog"] button[type="submit"]').click();

    await expect(
      page.locator('[role="alertdialog"]'),
    ).not.toBeVisible({ timeout: 10_000 });

    await expect(page.getByText(taskTitle).first()).toBeVisible({ timeout: 5_000 });
  });
});
