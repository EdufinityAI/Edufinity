import { SignUp } from "@clerk/react";
import { AuthShell } from "@/auth/auth-shell";
import { clerkAppearance } from "@/auth/clerk-appearance";

export function SignUpPage() {
  return (
    <AuthShell>
      <SignUp
        appearance={clerkAppearance}
        path="/sign-up"
        routing="path"
        signInUrl="/sign-in"
        fallbackRedirectUrl="/"
      />
    </AuthShell>
  );
}
