import { api } from "@/lib/axios";

/**
 * Update the current user's profile.
 *
 * Calls PATCH /users/me.
 * Backend expects at least one of: name, email.
 */
export async function updateProfile(params: { name?: string; email?: string }) {
  const { data } = await api.patch("/users/me", params);
  return data;
}
