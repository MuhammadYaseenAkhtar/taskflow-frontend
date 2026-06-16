import { api } from "@/lib/axios";

export interface RegisterParams {
  name: string;
  email: string;
  password: string;
}

export interface UserResponse {
  id: string;
  name: string;
  email: string;
}

export interface RegisterResponse {
  success: boolean;
  message: string;
  data: UserResponse;
}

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
