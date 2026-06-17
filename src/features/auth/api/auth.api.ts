import { api } from "@/lib/axios";
import type { LoginFormData } from "@/features/auth/schemas/auth.schemas";

/** Params expected by the register endpoint. */
export interface RegisterParams {
  name: string;
  email: string;
  password: string;
}

/** A user object as returned by the backend. */
export interface UserResponse {
  id: string;
  name: string;
  email: string;
}

/** Shape of the server response on successful registration. */
export interface RegisterResponse {
  success: boolean;
  message: string;
  data: UserResponse;
}

/** Shape of the login response (same as register). */
export type LoginResponse = RegisterResponse;

/**
 * Send registration data to the backend.
 *
 * Calls POST /auth/register.
 * The backend sets an httpOnly cookie on success, so subsequent
 * requests will be authenticated automatically.
 */
export async function register({
  name,
  email,
  password,
}: RegisterParams): Promise<RegisterResponse> {
  const { data } = await api.post<RegisterResponse>("/auth/register", {
    name,
    email,
    password,
  });
  return data;
}

/**
 * Log in with email and password.
 *
 * Calls POST /auth/login.
 * Backend sets httpOnly access + refresh cookies on success.
 */
export async function login({
  email,
  password,
}: LoginFormData): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>("/auth/login", {
    email,
    password,
  });
  return data;
}
