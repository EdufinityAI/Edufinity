import { render, waitFor } from "@testing-library/react";
import { useEffect } from "react";
import { describe, expect, it, vi } from "vitest";

const clerk = vi.hoisted(() => ({
  getToken: vi.fn().mockResolvedValue("restored-token"),
  signOut: vi.fn(),
}));

vi.mock("@clerk/react", () => ({
  useAuth: () => ({ getToken: clerk.getToken }),
  useClerk: () => ({ signOut: clerk.signOut }),
}));

import { ClerkSessionBridge } from "@/auth/clerk-session-bridge";
import { clerkTokenProvider } from "@/auth/clerk-token-provider";

describe("ClerkSessionBridge", () => {
  it("binds the restored token before descendant data effects run", async () => {
    function DataConsumer() {
      useEffect(() => {
        void clerkTokenProvider.getAccessToken();
      }, []);
      return null;
    }

    render(<ClerkSessionBridge><DataConsumer /></ClerkSessionBridge>);

    await waitFor(() => expect(clerk.getToken).toHaveBeenCalledOnce());
  });
});
