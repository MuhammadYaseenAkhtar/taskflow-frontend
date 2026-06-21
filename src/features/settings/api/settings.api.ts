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

/**
 * Update the current user's password.
 *
 * Calls PATCH /users/me/password.
 * Backend expects oldPassword and newPassword.
 * On success, the backend clears auth cookies — the user is logged out.
 */
export async function updatePassword(params: {
	oldPassword: string;
	newPassword: string;
}) {
	const { data } = await api.patch("/users/me/password", params);
	return data;
}
