import { api } from "@/lib/axios";
import type { LoginFormData } from "@/features/auth/schemas/auth.schemas";

/** Params expected by the register endpoint. */
export interface RegisterParams {
  name: string;
  email: string;
  password: string;
}

/** A minimal user object returned by register and login. */
export interface UserResponse {
  id: string;
  name: string;
  email: string;
}

/** Full user profile returned by GET /me. */
export interface MeResponse {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  createdAt: string;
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

/** Wrapper type for the GET /me response (same pattern as RegisterResponse). */
interface MeApiResponse {
  success: boolean;
  message: string;
  data: MeResponse;
}

/**
 * Fetch the currently authenticated user's profile.
 *
 * Calls GET /me.
 * Backend identifies the user via httpOnly cookie.
 * Throws on 401 if not authenticated.
 */
export async function getMe(): Promise<MeResponse> {
  const { data } = await api.get<MeApiResponse>("/users/me");
  return data.data;
}

/**
 * Log out the current user.
 *
 * Calls POST /auth/logout.
 * Backend clears httpOnly cookies and invalidates the refresh token.
 */
export async function logout(): Promise<void> {
  await api.post("/auth/logout");
}

/**
 * Log out of all active sessions (all devices).
 *
 * Calls POST /auth/logout-all.
 * Backend invalidates all refresh tokens for the current user.
 * The user will need to log in again on every device.
 */
export async function logoutAll(): Promise<void> {
  await api.post("/auth/logout-all");
}

/**
 * Refresh the access token using the httpOnly refresh cookie.
 *
 * Calls POST /auth/refresh. The browser automatically sends the
 * refresh cookie. On success, the backend sets new access + refresh
 * cookies. On failure, both cookies are cleared.
 */
export async function refreshToken(): Promise<void> {
  await api.post("/auth/refresh");
}
