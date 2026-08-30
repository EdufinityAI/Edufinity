import { useAuth, useClerk } from "@clerk/react";
import { useEffect, type ReactNode } from "react";
import { clerkTokenProvider } from "@/auth/clerk-token-provider";

export function ClerkSessionBridge({ children }: { children: ReactNode }) {
  const { getToken } = useAuth();
  const { signOut } = useClerk();

  useEffect(() => clerkTokenProvider.bind({
    getToken,
    signOut: () => void signOut(),
  }), [getToken, signOut]);

  return children;
}
