import { describe, expect, it } from "vitest";
import { SessionService } from "@/auth/session-service";

describe("SessionService", () => {
  it("returns the token while the session is active", async () => {
    const storage = createStorage();
    const sessions = new SessionService(storage, () => 1_000);

    sessions.saveSession({ accessToken: "access-token", expiresAt: 2_000 });

    await expect(sessions.getAccessToken()).resolves.toBe("access-token");
  });

  it("clears an expired session before returning a token", async () => {
    const storage = createStorage();
    const sessions = new SessionService(storage, () => 2_001);
    sessions.saveSession({ accessToken: "expired-token", expiresAt: 2_000 });

    await expect(sessions.getAccessToken()).resolves.toBeNull();
    expect(storage.getItem("edufinity.auth-session")).toBeNull();
  });

  it("clears malformed session data", () => {
    const storage = createStorage();
    storage.setItem("edufinity.auth-session", "not-json");
    const sessions = new SessionService(storage);

    expect(sessions.getActiveSession()).toBeNull();
    expect(storage.getItem("edufinity.auth-session")).toBeNull();
  });
});

function createStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => void values.delete(key),
    setItem: (key, value) => void values.set(key, value),
  };
}
