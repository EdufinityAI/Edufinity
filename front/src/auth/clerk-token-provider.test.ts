import { describe, expect, it, vi } from "vitest";
import { ClerkTokenProvider } from "@/auth/clerk-token-provider";

describe("ClerkTokenProvider", () => {
  it("gets Clerk's current token instead of storing a token copy", async () => {
    const provider = new ClerkTokenProvider();
    const getToken = vi.fn().mockResolvedValueOnce("token-1").mockResolvedValueOnce("token-2");
    provider.bind({ getToken, signOut: vi.fn() });

    await expect(provider.getAccessToken()).resolves.toBe("token-1");
    await expect(provider.getAccessToken()).resolves.toBe("token-2");
    expect(getToken).toHaveBeenCalledTimes(2);
  });

  it("signs out through Clerk after the API rejects a session", () => {
    const provider = new ClerkTokenProvider();
    const signOut = vi.fn();
    provider.bind({ getToken: vi.fn().mockResolvedValue(null), signOut });

    provider.clearSession();

    expect(signOut).toHaveBeenCalledOnce();
  });

  it("clears only the active React binding", async () => {
    const provider = new ClerkTokenProvider();
    const unbindFirst = provider.bind({ getToken: vi.fn().mockResolvedValue("first"), signOut: vi.fn() });
    provider.bind({ getToken: vi.fn().mockResolvedValue("second"), signOut: vi.fn() });

    unbindFirst();

    await expect(provider.getAccessToken()).resolves.toBe("second");
  });
});
