import { EdufinityLogo } from "@/components/branding/edufinity-logo";
import { AppFooter } from "@/components/layout/app-footer";

export function App() {
  return (
    <div className="flex min-h-screen flex-col bg-gray-25">
      <header className="border-b border-gray-200 bg-white px-4 py-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <EdufinityLogo />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-16 text-center">
        <h1 className="text-display-sm font-semibold tracking-tight text-gray-900 sm:text-display-md">
          Hello from Edufinity
        </h1>
      </main>

      <AppFooter />
    </div>
  );
}
