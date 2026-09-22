import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiClient } from "@/api/api-client";
import type { TokenProvider } from "@/auth/token-provider";

describe("ApiClient", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("attaches the active Bearer token and parses the response", async () => {
    const { provider: tokenProvider } = createTokenProvider("active-token");
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ status: "ok" }));
    vi.stubGlobal("fetch", fetchMock);
    const api = new ApiClient("/api", tokenProvider, 1_000);

    const result = await api.request("/health", {
      parser: (payload) => payload as { status: string },
    });

    expect(result).toEqual({ status: "ok" });
    const request = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(new Headers(request.headers).get("Authorization")).toBe("Bearer active-token");
  });

  it("invalidates the session after an unauthorized response", async () => {
    const { provider: tokenProvider, clearSession } = createTokenProvider("expired-token");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ error: "unauthorized" }, 401)));
    const api = new ApiClient("/api", tokenProvider, 1_000);

    await expect(api.request("/private", { parser: (payload) => payload })).rejects.toMatchObject({
      status: 401,
      code: "unauthorized",
    });
    expect(clearSession).toHaveBeenCalledOnce();
  });

  it("does not sign out when a request races ahead of Clerk token restoration", async () => {
    const { provider: tokenProvider, clearSession } = createTokenProvider(null);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ error: "unauthorized" }, 401)));
    const api = new ApiClient("/api", tokenProvider, 1_000);

    await expect(api.request("/v1/discussions", {
      parser: (payload) => payload,
    })).rejects.toMatchObject({ status: 401 });

    expect(clearSession).not.toHaveBeenCalled();
  });

  it("reports invalid backend payloads separately from network errors", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ unexpected: true })));
    const { provider: tokenProvider } = createTokenProvider(null);
    const api = new ApiClient("/api", tokenProvider, 1_000);

    await expect(
      api.request("/health", {
        parser: () => {
          throw new Error("invalid shape");
        },
      }),
    ).rejects.toMatchObject({ status: 502, code: "invalid_response" });
  });
});

function createTokenProvider(token: string | null) {
  const clearSession = vi.fn();
  const provider: TokenProvider = {
    getAccessToken: vi.fn().mockResolvedValue(token),
    clearSession,
  };

  return {
    provider,
    clearSession,
  };
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
