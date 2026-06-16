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

api.interceptors.response.use(
  (response) => response,
  (error) => {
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
