import type { TokenProvider } from "@/auth/token-provider";

const SESSION_STORAGE_KEY = "edufinity.auth-session";

export type AuthSession = {
  accessToken: string;
  expiresAt: number;
};

type StorageAdapter = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export class SessionService implements TokenProvider {
  constructor(
    private readonly storage: StorageAdapter,
    private readonly now: () => number = Date.now,
  ) {}

  saveSession(session: AuthSession): void {
    if (!session.accessToken.trim()) {
      throw new Error("An access token is required to create a session.");
    }

    this.storage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  }

  getActiveSession(): AuthSession | null {
    const storedSession = this.storage.getItem(SESSION_STORAGE_KEY);
    if (!storedSession) return null;

    try {
      const session: unknown = JSON.parse(storedSession);
      if (!isAuthSession(session)) {
        this.clearSession();
        return null;
      }

      if (session.expiresAt <= this.now()) {
        this.clearSession();
        return null;
      }

      return session;
    } catch {
      this.clearSession();
      return null;
    }
  }

  async getAccessToken(): Promise<string | null> {
    return this.getActiveSession()?.accessToken ?? null;
  }

  clearSession(): void {
    this.storage.removeItem(SESSION_STORAGE_KEY);
  }
}

function isAuthSession(value: unknown): value is AuthSession {
  if (!value || typeof value !== "object") return false;
  const session = value as Record<string, unknown>;
  return (
    typeof session.accessToken === "string" &&
    session.accessToken.length > 0 &&
    typeof session.expiresAt === "number"
  );
}
