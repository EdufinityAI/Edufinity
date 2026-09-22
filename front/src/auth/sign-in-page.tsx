import { SignIn } from "@clerk/react";
import { AuthPage } from "@/auth/auth-page";
import { clerkAppearance } from "@/auth/clerk-appearance";

export function SignInPage() {
  return (
    <AuthPage>
      <SignIn
        appearance={clerkAppearance}
        path="/sign-in"
        routing="path"
        signUpUrl="/sign-up"
        fallbackRedirectUrl="/"
        forceRedirectUrl="/"
      />
    </AuthPage>
  );
}
