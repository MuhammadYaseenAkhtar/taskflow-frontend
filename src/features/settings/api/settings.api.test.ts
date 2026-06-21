import { describe, it, expect, vi, beforeEach } from "vitest";
import { api } from "@/lib/axios";
import { updateProfile, updatePassword } from "./settings.api";

vi.mock("@/lib/axios", () => ({
  api: {
    patch: vi.fn(),
  },
}));

describe("updateProfile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls PATCH /users/me with name and email", async () => {
    const mockResponse = {
      data: {
        success: true,
        data: {
          id: "1",
          name: "Updated User",
          email: "new@example.com",
        },
      },
    };

    vi.mocked(api.patch).mockResolvedValueOnce(mockResponse);

    const result = await updateProfile({
      name: "Updated User",
      email: "new@example.com",
    });

    expect(api.patch).toHaveBeenCalledWith("/users/me", {
      name: "Updated User",
      email: "new@example.com",
    });
    expect(result).toEqual(mockResponse.data);
  });

  it("calls PATCH /users/me with only name", async () => {
    vi.mocked(api.patch).mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          id: "1",
          name: "Only Name",
          email: "test@example.com",
        },
      },
    });

    await updateProfile({ name: "Only Name" });

    expect(api.patch).toHaveBeenCalledWith("/users/me", {
      name: "Only Name",
    });
  });

  it("throws on network error", async () => {
    vi.mocked(api.patch).mockRejectedValueOnce(new Error("Network error"));

    await expect(
      updateProfile({ name: "Test" }),
    ).rejects.toThrow("Network error");
  });
});

describe("updatePassword", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls PATCH /users/me/password with oldPassword and newPassword", async () => {
    const mockResponse = {
      data: {
        success: true,
        message: "Password has been changed successfully.",
      },
    };

    vi.mocked(api.patch).mockResolvedValueOnce(mockResponse);

    const result = await updatePassword({
      oldPassword: "oldpass123",
      newPassword: "newpass456",
    });

    expect(api.patch).toHaveBeenCalledWith("/users/me/password", {
      oldPassword: "oldpass123",
      newPassword: "newpass456",
    });
    expect(result).toEqual(mockResponse.data);
  });

  it("throws on API error", async () => {
    vi.mocked(api.patch).mockRejectedValueOnce(new Error("Update failed"));

    await expect(
      updatePassword({ oldPassword: "old", newPassword: "new" }),
    ).rejects.toThrow("Update failed");
  });
});
