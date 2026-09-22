import { ClerkProvider } from "@clerk/react";
import { useNavigate } from "react-router";
import { App } from "@/app/app";
import { ClerkSessionBridge } from "@/auth/clerk-session-bridge";
import { ClerkSetupNotice } from "@/auth/clerk-setup-notice";
import { environment } from "@/config/environment";

export function ClerkRoot() {
  const navigate = useNavigate();

  if (!environment.clerkPublishableKey) return <ClerkSetupNotice />;

  return (
    <ClerkProvider
      publishableKey={environment.clerkPublishableKey}
      routerPush={(to) => void navigate(to)}
      routerReplace={(to) => void navigate(to, { replace: true })}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/"
      signUpFallbackRedirectUrl="/"
    >
      <ClerkSessionBridge>
        <App />
      </ClerkSessionBridge>
    </ClerkProvider>
  );
}
