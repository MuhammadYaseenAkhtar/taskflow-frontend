import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { AxiosError } from "axios";
import { ApiError } from "@/lib/api-error";

// Mock env so the test works without a .env file (e.g. in CI).
vi.mock("@/lib/env", () => ({
  env: { VITE_API_URL: "http://localhost:3000" },
}));

import { api } from "@/lib/axios";

/**
 * Create a minimal AxiosError that the interceptor can inspect.
 *
 * The interceptor checks:
 *   - error.response?.status
 *   - error.config.url
 *   - error.config._retry
 *   - error.response.data?.message (error wrapper)
 */
function createAxiosError(
  status: number,
  url: string,
  overrides?: { retry?: boolean; message?: string },
): AxiosError {
  const config = { url, _retry: overrides?.retry ?? false };
  const response = {
    status,
    data: overrides?.message !== undefined
      ? { message: overrides.message }
      : {},
  };
  return {
    isAxiosError: true,
    response,
    config,
    message: `Request failed with status code ${status}`,
  } as unknown as AxiosError;
}

describe("refresh interceptor", () => {
  let adapter: ReturnType<typeof vi.fn>;
  let originalAdapter: typeof api.defaults.adapter;

  beforeEach(() => {
    originalAdapter = api.defaults.adapter;
    adapter = vi.fn();
    api.defaults.adapter = adapter as unknown as typeof api.defaults.adapter;
  });

  afterEach(() => {
    api.defaults.adapter = originalAdapter;
  });

  it("passes non-401 errors through without attempting refresh", async () => {
    adapter.mockRejectedValue(createAxiosError(500, "/users/me"));

    await expect(api.get("/users/me")).rejects.toThrow(
      "Something went wrong. Please try again.",
    );
    // The interceptor's first guard checks status !== 401 and skips.
    // No refresh call should be made.
    expect(adapter).toHaveBeenCalledTimes(1);
  });

  it("retries the request after a successful token refresh", async () => {
    let callCount = 0;
    adapter.mockImplementation((config: { url?: string }) => {
      if (config.url?.endsWith("/auth/refresh")) {
        return Promise.resolve({
          data: {},
          status: 200,
          statusText: "OK",
          headers: {},
          config,
        });
      }
      callCount++;
      if (callCount === 1) {
        return Promise.reject(createAxiosError(401, config.url ?? ""));
      }
      return Promise.resolve({
        data: { id: "1" },
        status: 200,
        statusText: "OK",
        headers: {},
        config,
      });
    });

    const response = await api.get("/users/me");
    expect(response.data).toEqual({ id: "1" });
    // Call 1: GET /users/me → 401
    // Call 2: POST /auth/refresh → 200
    // Call 3: GET /users/me (retry) → 200
    expect(adapter).toHaveBeenCalledTimes(3);
  });

  it("does not retry when the refresh attempt fails", async () => {
    adapter.mockImplementation((config: { url?: string }) => {
      if (config.url?.endsWith("/auth/refresh")) {
        return Promise.reject(createAxiosError(401, "/auth/refresh"));
      }
      return Promise.reject(createAxiosError(401, config.url ?? ""));
    });

    await expect(api.get("/users/me")).rejects.toBeInstanceOf(ApiError);
    // Call 1: GET /users/me → 401
    // Call 2: POST /auth/refresh → 401 (caught by catch block → no retry)
    expect(adapter).toHaveBeenCalledTimes(2);
  });

  it("does not retry the /auth/refresh endpoint itself", async () => {
    adapter.mockRejectedValue(createAxiosError(401, "/auth/refresh"));

    await expect(api.post("/auth/refresh")).rejects.toBeInstanceOf(ApiError);
    // The URL guard catches /auth/refresh and passes through immediately.
    expect(adapter).toHaveBeenCalledTimes(1);
  });

  it("does not retry when _retry is already set", async () => {
    adapter.mockRejectedValue(
      createAxiosError(401, "/users/me", { retry: true }),
    );

    await expect(api.get("/users/me")).rejects.toBeInstanceOf(ApiError);
    // The _retry guard catches it and passes through.
    expect(adapter).toHaveBeenCalledTimes(1);
  });

  it("produces an ApiError with correct status and message", async () => {
    adapter.mockImplementation((config: { url?: string }) => {
      if (config.url?.endsWith("/auth/refresh")) {
        return Promise.reject(
          createAxiosError(401, "/auth/refresh", { message: "Unauthorized" }),
        );
      }
      return Promise.reject(
        createAxiosError(401, config.url ?? "", { message: "Unauthorized" }),
      );
    });

    let error: unknown;
    try {
      await api.get("/users/me");
    } catch (e) {
      error = e;
    }

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(401);
    expect((error as ApiError).message).toBe("Unauthorized");
  });
});
