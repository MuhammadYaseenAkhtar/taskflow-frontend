import { describe, it, expect, vi, beforeEach } from "vitest";
import { api } from "@/lib/axios";
import { getMe, logout } from "./auth.api";

vi.mock("@/lib/axios", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe("getMe", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns the unwrapped user profile on success", async () => {
    const mockUser = {
      id: "1",
      name: "Test User",
      email: "test@example.com",
      avatarUrl: null,
      createdAt: "2024-01-01T00:00:00Z",
    };

    vi.mocked(api.get).mockResolvedValueOnce({
      data: { success: true, message: "Fetched", data: mockUser },
    });

    const result = await getMe();
    expect(api.get).toHaveBeenCalledWith("/users/me");
    expect(result).toEqual(mockUser);
  });

  it("throws on network error", async () => {
    const error = new Error("Network error");
    vi.mocked(api.get).mockRejectedValueOnce(error);

    await expect(getMe()).rejects.toThrow("Network error");
  });
});

describe("logout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls POST /auth/logout", async () => {
    vi.mocked(api.post).mockResolvedValueOnce({ data: undefined });

    await logout();
    expect(api.post).toHaveBeenCalledWith("/auth/logout");
  });

  it("throws on API error", async () => {
    const error = new Error("Logout failed");
    vi.mocked(api.post).mockRejectedValueOnce(error);

    await expect(logout()).rejects.toThrow("Logout failed");
  });
});
