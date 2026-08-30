import type { TokenProvider } from "@/auth/token-provider";

type ClerkSessionBinding = {
  getToken: () => Promise<string | null>;
  signOut: () => void;
};

export class ClerkTokenProvider implements TokenProvider {
  private binding: ClerkSessionBinding | null = null;

  bind(binding: ClerkSessionBinding): () => void {
    this.binding = binding;
    return () => {
      if (this.binding === binding) this.binding = null;
    };
  }

  async getAccessToken(): Promise<string | null> {
    return this.binding?.getToken() ?? null;
  }

  clearSession(): void {
    this.binding?.signOut();
  }
}

export const clerkTokenProvider = new ClerkTokenProvider();
