import { useAuth, useClerk } from "@clerk/react";
import { useLayoutEffect, type ReactNode } from "react";
import { clerkTokenProvider } from "@/auth/clerk-token-provider";

export function ClerkSessionBridge({ children }: { children: ReactNode }) {
  const { getToken } = useAuth();
  const { signOut } = useClerk();

  // Bind before descendant passive effects run. The dashboard fetches data on
  // mount, so a passive binding here could let its first request leave without
  // the restored token and turn that 401 into an accidental sign-out.
  useLayoutEffect(() => clerkTokenProvider.bind({
    getToken,
    signOut: () => void signOut(),
  }), [getToken, signOut]);

  return children;
}
