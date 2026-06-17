import { api } from "@/lib/axios";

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
