import type { ReactNode } from "react";
import { EdufinityLogo } from "@/components/branding/edufinity-logo";
import { AppFooter } from "@/components/layout/app-footer";

export function AppShell({
  children,
  headerActions,
}: {
  children: ReactNode;
  headerActions?: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-gray-25">
      <header className="sticky top-0 z-30 border-b border-gray-200 bg-white px-4 py-3 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <EdufinityLogo />
          {headerActions}
        </div>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
      <AppFooter />
    </div>
  );
}
