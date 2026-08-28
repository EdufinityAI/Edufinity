import { ClerkProvider } from "@clerk/react";
import { useNavigate } from "react-router";
import { App } from "@/app/app";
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
    >
      <App />
    </ClerkProvider>
  );
}
