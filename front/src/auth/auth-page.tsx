import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";

export function AuthPage({ children }: { children: ReactNode }) {
  return (
    <AppShell>
      <div className="flex flex-1 items-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto grid w-full max-w-5xl gap-10 md:grid-cols-[.85fr_1.15fr] md:items-center md:gap-16">
          <aside className="hidden border-t-2 border-gray-900 pt-5 md:block">
            <p className="text-xs font-semibold uppercase tracking-[.12em] text-brand-700">Your learning workspace</p>
            <h1 className="mt-3 text-2xl font-semibold tracking-[-0.025em] text-gray-900">Pick up where you left off.</h1>
            <p className="mt-3 max-w-sm text-sm leading-6 text-gray-600">Your tutor conversations, course plan, and interactive lessons stay connected to your account.</p>
          </aside>
          <div className="w-full max-w-md border-t border-gray-200 pt-6 md:border-l md:border-t-0 md:pl-12 md:pt-0">
            {children}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
