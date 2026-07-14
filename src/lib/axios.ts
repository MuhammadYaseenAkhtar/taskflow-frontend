import axios from "axios";
import { env } from "./env";
import { ApiError } from "./api-error";

export const api = axios.create({
  baseURL: env.VITE_API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

/** Non-null while a token refresh is in flight. */
let refreshInProgress: Promise<unknown> | null = null;

/**
 * Response interceptor (registered second, runs first for errors).
 *
 * On 401, tries POST /auth/refresh to get new cookies, then retries
 * the original request. If the refresh fails, the 401 passes through.
 * Concurrent 401s share one refresh call.
 */
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const failedRequest = error.config;

    if (error.response?.status !== 401) return Promise.reject(error);
    if (failedRequest._retry) return Promise.reject(error);
    if (failedRequest.url === "/auth/refresh") return Promise.reject(error);

    if (!refreshInProgress) {
      refreshInProgress = api.post("/auth/refresh").finally(() => {
        refreshInProgress = null;
      });
    }

    try {
      await refreshInProgress;
      failedRequest._retry = true;
      return api(failedRequest);
    } catch {
      return Promise.reject(error);
    }
  },
);

/**
 * Response interceptor (registered first, runs second for errors).
 *
 * Wraps server errors in ApiError.
 */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Already wrapped — pass through (e.g. from a retry in the 401 handler)
    if (error instanceof ApiError) {
      return Promise.reject(error);
    }

    if (error.response) {
      const message =
        error.response.data?.message || "Something went wrong. Please try again.";
      return Promise.reject(
        new ApiError(message, error.response.status, error.response.data ?? null),
      );
    }
    return Promise.reject(
      new ApiError("Something went wrong. Please try again.", 0, null),
    );
  },
);
