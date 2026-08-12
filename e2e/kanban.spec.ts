import { test, expect, type Page } from "@playwright/test";
import { cleanupE2EData, loginAsDemo } from "./helpers";

const API = "https://taskflow-api-3574.onrender.com/api/v1";

interface ApiResponse<T> {
  data: T;
}

interface KanbanData {
  workspaceId: string;
  projectId: string;
  taskId: string;
  taskTitle: string;
}

/**
 * Create the exact workspace, project, and TODO task required by this test.
 * API setup is faster and more reliable than depending on seeded production data.
 */
async function setupKanbanData(page: Page): Promise<KanbanData> {
  const cookies = await page.context().cookies();
  const headers = {
    Cookie: cookies.map((cookie) => `${cookie.name}=${cookie.value}`).join("; "),
    "Content-Type": "application/json",
  };

  const workspaceName = `E2E Kanban Workspace ${Date.now()}`;
  const workspaceResponse = await fetch(`${API}/workspaces`, {
    method: "POST",
    headers,
    body: JSON.stringify({ name: workspaceName }),
  });
  expect(workspaceResponse.ok).toBeTruthy();
  const workspace = (
    (await workspaceResponse.json()) as ApiResponse<{ id: string }>
  ).data;

  const projectResponse = await fetch(
    `${API}/workspaces/${workspace.id}/projects`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({ name: `E2E Kanban Project ${Date.now()}` }),
    },
  );
  expect(projectResponse.ok).toBeTruthy();
  const project = (
    (await projectResponse.json()) as ApiResponse<{ id: string }>
  ).data;

  const taskTitle = `E2E Kanban Task ${Date.now()}`;
  const taskResponse = await fetch(
    `${API}/workspaces/${workspace.id}/projects/${project.id}/tasks`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({ title: taskTitle, priority: "MEDIUM" }),
    },
  );
  expect(taskResponse.ok).toBeTruthy();
  const task = (
    (await taskResponse.json()) as ApiResponse<{ id: string }>
  ).data;

  // Confirm the task is readable before navigating the browser. This avoids
  // racing the deployed API when the database is briefly slower than usual.
  for (let attempt = 0; attempt < 10; attempt++) {
    const listResponse = await fetch(
      `${API}/workspaces/${workspace.id}/projects/${project.id}/tasks?limit=100`,
      { headers },
    );
    if (listResponse.ok) {
      const body = (await listResponse.json()) as {
        data?: Array<{ title: string }>;
      };
      if (body.data?.some((task) => task.title === taskTitle)) {
        break;
      }
    }
    if (attempt === 9) {
      throw new Error("Created Kanban task was not returned by the task list API");
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  return {
    workspaceId: workspace.id,
    projectId: project.id,
    taskId: task.id,
    taskTitle,
  };
}

test.describe("Kanban drag-and-drop", () => {
  test.afterEach(async ({ page }) => {
    await cleanupE2EData(page);
  });

  test("drag a task card from Todo to In Progress and persist the status", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await loginAsDemo(page);
    const target = await setupKanbanData(page);

    await page.goto(
      `/workspaces/${target.workspaceId}/projects/${target.projectId}`,
    );
    await page.waitForURL("**/projects/**");

    const boardButton = page.getByRole("button", { name: "Board" });
    await expect(boardButton).toBeVisible();
    await boardButton.click();

    // Use the existing visible status labels so this E2E test can validate
    // the currently deployed demo as well as builds containing test IDs.
    const todoLabel = page.getByText("Todo", { exact: true }).first();
    const inProgressLabel = page
      .getByText("In Progress", { exact: true })
      .first();

    await expect(todoLabel).toBeVisible({ timeout: 15_000 });
    await expect(inProgressLabel).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(target.taskTitle, { exact: true })).toBeVisible({
      timeout: 20_000,
    });

    const taskCard = page.getByText(target.taskTitle, { exact: true });
    const sourceBox = await taskCard.boundingBox();
    const targetBox = await inProgressLabel.boundingBox();
    expect(sourceBox).not.toBeNull();
    expect(targetBox).not.toBeNull();

    const sourceX = sourceBox!.x + sourceBox!.width / 2;
    const sourceY = sourceBox!.y + sourceBox!.height / 2;
    const targetX = targetBox!.x + targetBox!.width / 2;
    const targetY = targetBox!.y + targetBox!.height / 2;

    await page.mouse.move(sourceX, sourceY);
    await page.mouse.down();
    for (let step = 1; step <= 10; step++) {
      await page.mouse.move(
        sourceX + ((targetX - sourceX) * step) / 10,
        sourceY + ((targetY - sourceY) * step) / 10,
      );
      await page.waitForTimeout(30);
    }
    await page.mouse.up();

    // Verify persistence through the API, not just the optimistic UI cache.
    const cookies = await page.context().cookies();
    const cookieHeader = cookies
      .map((cookie) => `${cookie.name}=${cookie.value}`)
      .join("; ");
    let status: string | undefined;
    for (let attempt = 0; attempt < 10; attempt++) {
      const response = await fetch(
        `${API}/workspaces/${target.workspaceId}/projects/${target.projectId}/tasks/${target.taskId}`,
        { headers: { Cookie: cookieHeader } },
      );
      if (response.ok) {
        const body = (await response.json()) as ApiResponse<{ status: string }>;
        status = body.data.status;
        if (status === "IN_PROGRESS") break;
      }
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    expect(status).toBe("IN_PROGRESS");

    await page.reload();
    await page.getByRole("button", { name: "Board", exact: true }).click();
    await expect(page.getByText(target.taskTitle, { exact: true })).toBeVisible({
      timeout: 10_000,
    });
  });
});
