import { SignUp } from "@clerk/react";
import { AuthPage } from "@/auth/auth-page";
import { clerkAppearance } from "@/auth/clerk-appearance";

export function SignUpPage() {
  return (
    <AuthPage>
      <SignUp
        appearance={clerkAppearance}
        path="/sign-up"
        routing="path"
        signInUrl="/sign-in"
        fallbackRedirectUrl="/"
        forceRedirectUrl="/"
      />
    </AuthPage>
  );
}
