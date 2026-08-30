import { AppShell } from "@/components/layout/app-shell";

export function ClerkSetupNotice() {
  return (
    <AppShell>
      <div className="flex flex-1 items-center justify-center px-4 py-12 text-center">
        <div className="max-w-lg rounded-2xl border border-gray-200 bg-white p-8 shadow-lg">
          <h1 className="text-display-sm font-semibold text-gray-900">Connect Clerk to continue</h1>
          <p className="mt-3 text-sm text-gray-600">
            Add <code>VITE_CLERK_PUBLISHABLE_KEY</code> to <code>front/.env.local</code> and restart Vite.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
