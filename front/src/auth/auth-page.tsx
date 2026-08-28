import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";

export function AuthPage({ children }: { children: ReactNode }) {
  return (
    <AppShell>
      <div className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-lg sm:p-8">
          {children}
        </div>
      </div>
    </AppShell>
  );
}
