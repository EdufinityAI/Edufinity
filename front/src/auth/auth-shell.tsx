import type { ReactNode } from "react";
import { BookOpen01, CheckCircle } from "@untitledui/icons";
import { EdufinityLogo } from "@/components/branding/edufinity-logo";
import { AppFooter } from "@/components/layout/app-footer";

const benefits = [
  "Continue every learning journey where you left off",
  "Keep your profile and progress connected across devices",
  "Use secure sessions managed by Clerk",
];

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-gray-25">
      <main className="relative flex flex-1 overflow-hidden">
        <div className="page-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto grid w-full max-w-7xl lg:grid-cols-2">
          <section className="hidden border-r border-gray-200 px-12 py-14 lg:flex lg:flex-col lg:justify-between">
            <a href="/" aria-label="Edufinity home" className="w-fit rounded-lg outline-hidden focus-visible:ring-4 focus-visible:ring-brand-100">
              <EdufinityLogo />
            </a>

            <div className="max-w-lg py-16">
              <span className="mb-6 inline-flex size-12 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
                <BookOpen01 className="size-6" aria-hidden="true" />
              </span>
              <p className="mb-3 text-sm font-semibold text-brand-700">Learn without limits</p>
              <h1 className="text-display-md font-semibold tracking-tight text-gray-900 sm:text-display-lg">
                Your next breakthrough starts here.
              </h1>
              <p className="mt-5 text-lg text-gray-600">
                Sign in to a focused learning space that adapts to your questions and goals.
              </p>
              <ul className="mt-8 space-y-4">
                {benefits.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-3 text-sm text-gray-700">
                    <CheckCircle className="mt-0.5 size-5 shrink-0 text-brand-600" aria-hidden="true" />
                    {benefit}
                  </li>
                ))}
              </ul>
            </div>

            <p className="text-sm text-gray-500">A private place to ask, understand, and grow.</p>
          </section>

          <section className="flex min-w-0 flex-col px-4 py-8 sm:px-8 lg:px-12 lg:py-14">
            <a href="/" aria-label="Edufinity home" className="mb-10 w-fit rounded-lg outline-hidden focus-visible:ring-4 focus-visible:ring-brand-100 lg:hidden">
              <EdufinityLogo />
            </a>
            <div className="mx-auto flex w-full max-w-md flex-1 items-center">
              <div className="w-full rounded-2xl border border-gray-200 bg-white p-6 shadow-lg sm:p-8">
                {children}
              </div>
            </div>
          </section>
        </div>
      </main>
      <AppFooter />
    </div>
  );
}
