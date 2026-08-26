import { EdufinityLogo } from "@/components/branding/edufinity-logo";
import { AppFooter } from "@/components/layout/app-footer";

export function ClerkSetupNotice() {
  return (
    <div className="flex min-h-screen flex-col bg-gray-25">
      <main className="page-grid flex flex-1 items-center justify-center px-4 py-12">
        <section className="relative w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-lg">
          <EdufinityLogo className="justify-center" />
          <h1 className="mt-8 text-display-xs font-semibold text-gray-900">Connect Clerk to continue</h1>
          <p className="mt-3 text-sm text-gray-600">
            Add your Clerk publishable key to <code className="rounded bg-gray-100 px-1.5 py-0.5 text-gray-700">front/.env.local</code>, then restart the development server.
          </p>
          <pre className="mt-6 overflow-x-auto rounded-xl border border-gray-200 bg-gray-50 p-4 text-left text-xs text-gray-700">
            VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
          </pre>
        </section>
      </main>
      <AppFooter />
    </div>
  );
}
