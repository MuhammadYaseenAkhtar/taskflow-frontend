import axios from "axios";
import { env } from "./env";
import { ApiError } from "./api-error";

/**
 * Pre-configured Axios instance for all API calls.
 *
 * - baseURL is read from the VITE_API_URL environment variable
 * - withCredentials sends cookies (httpOnly refresh token) with every request
 */
export const api = axios.create({
  baseURL: env.VITE_API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * Axios response interceptor that catches server errors
 * and wraps them in our custom ApiError class.
 *
 * - If the server responded (4xx/5xx), we create an ApiError with the
 *   HTTP status and any data the server sent back.
 * - If the request failed without a response (network error), we create
 *   an ApiError with status 0 and a generic message.
 */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      // Server responded with an error status (4xx or 5xx)
      const message =
        error.response.data?.message || "Something went wrong. Please try again.";
      return Promise.reject(
        new ApiError(message, error.response.status, error.response.data ?? null),
      );
    }
    // No response received at all (network error, timeout, etc.)
    return Promise.reject(
      new ApiError("Something went wrong. Please try again.", 0, null),
    );
  },
);
