import { SignIn } from "@clerk/react";
import { AuthShell } from "@/auth/auth-shell";
import { clerkAppearance } from "@/auth/clerk-appearance";

export function SignInPage() {
  return (
    <AuthShell>
      <SignIn
        appearance={clerkAppearance}
        path="/sign-in"
        routing="path"
        signUpUrl="/sign-up"
        fallbackRedirectUrl="/"
      />
    </AuthShell>
  );
}
