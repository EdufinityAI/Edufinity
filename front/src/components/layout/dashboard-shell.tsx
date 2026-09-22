import { UserButton } from "@clerk/react";
import {
  BookOpen01,
  HelpCircle,
  Home02,
  Menu01,
  MessageChatCircle,
  Plus,
  XClose,
} from "@untitledui/icons";
import { useState, type ReactNode } from "react";
import { clerkAppearance } from "@/auth/clerk-appearance";
import { EdufinityLogo } from "@/components/branding/edufinity-logo";

type Area = "home" | "tutor" | "courses" | "course";

export function DashboardShell({
  children,
  area,
  onHome,
  onNew,
  onTutor,
  onCourses,
}: {
  children: ReactNode;
  area: Area;
  onHome: () => void;
  onNew: () => void;
  onTutor?: () => void;
  onCourses: () => void;
}) {
  const [open, setOpen] = useState(false);

  const nav = (
    <>
      <div className="px-5 py-[18px]"><EdufinityLogo /></div>
      <nav className="mt-4 flex-1 space-y-0.5 px-3" aria-label="Main navigation">
        <NavItem icon={Home02} label="Home" active={area === "home"} onClick={() => { setOpen(false); onHome(); }} />
        <NavItem icon={MessageChatCircle} label="AI tutor" active={area === "tutor"} onClick={() => { setOpen(false); (onTutor ?? onNew)(); }} />
        <NavItem icon={BookOpen01} label="My courses" active={area === "course" || area === "courses"} onClick={() => { setOpen(false); onCourses(); }} />
      </nav>
      <div className="px-3 pb-3">
        <button type="button" onClick={() => { setOpen(false); onNew(); }} className="flex w-full items-center justify-center gap-2 rounded-md bg-brand-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
          <Plus className="size-4" aria-hidden="true" /> New learning path
        </button>
      </div>
      <div className="border-t border-gray-200 p-3">
        <div className="flex items-center gap-3 px-2 py-2">
          <UserButton appearance={clerkAppearance} />
          <span className="min-w-0 flex-1 text-sm font-medium text-gray-700">Your account</span>
          <HelpCircle className="size-4 text-gray-400" aria-hidden="true" />
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-gray-25">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-gray-200 bg-white lg:flex">{nav}</aside>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gray-200 bg-white/95 px-4 backdrop-blur lg:hidden">
        <EdufinityLogo />
        <button type="button" onClick={() => setOpen(true)} aria-label="Open navigation" className="rounded-lg p-2 text-gray-600 hover:bg-gray-100">
          <Menu01 className="size-5" />
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close navigation" className="absolute inset-0 bg-gray-900/25 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
          <aside className="animate-rise absolute inset-y-0 left-0 flex w-[min(82vw,20rem)] flex-col bg-white shadow-2xl">
            <button type="button" onClick={() => setOpen(false)} aria-label="Close navigation" className="absolute right-3 top-4 rounded-lg p-2 text-gray-500 hover:bg-gray-100">
              <XClose className="size-5" />
            </button>
            {nav}
          </aside>
        </div>
      )}

      <main className="min-h-screen lg:pl-60">{children}</main>
    </div>
  );
}

function NavItem({ icon: Icon, label, active, onClick, disabled }: { icon: typeof Home02; label: string; active?: boolean; onClick?: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium ${active ? "bg-brand-50 text-brand-700" : disabled ? "cursor-not-allowed text-gray-300" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
    >
      <Icon className="size-5" aria-hidden="true" />
      {label}
    </button>
  );
}
