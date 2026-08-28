import { Show, UserButton } from "@clerk/react";
import { Link, Navigate, Route, Routes } from "react-router";
import { clerkAppearance } from "@/auth/clerk-appearance";
import { SignInPage } from "@/auth/sign-in-page";
import { SignUpPage } from "@/auth/sign-up-page";
import { AppShell } from "@/components/layout/app-shell";

function HomePage() {
  const accountActions = (
    <div className="flex items-center gap-2">
      <Show when="signed-out">
        <Link
          to="/sign-in"
          className="rounded-lg px-3 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50 hover:text-gray-900"
        >
          Sign in
        </Link>
        <Link
          to="/sign-up"
          className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-semibold text-white shadow-xs hover:bg-brand-700"
        >
          Sign up
        </Link>
      </Show>
      <Show when="signed-in">
        <UserButton appearance={clerkAppearance} />
      </Show>
    </div>
  );

  return (
    <AppShell headerActions={accountActions}>
      <div className="flex flex-1 items-center justify-center px-4 py-16 text-center">
        <h1 className="text-display-sm font-semibold tracking-tight text-gray-900 sm:text-display-md">
          Hello from Edufinity
        </h1>
      </div>
    </AppShell>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/sign-in/*" element={<SignInPage />} />
      <Route path="/sign-up/*" element={<SignUpPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
