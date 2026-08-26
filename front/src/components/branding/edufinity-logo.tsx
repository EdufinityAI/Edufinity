import { BookOpen01 } from "@untitledui/icons";

export function EdufinityLogo() {
  return (
    <a
      href="/"
      aria-label="Edufinity home"
      className="inline-flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
    >
      <span className="inline-flex size-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-xs">
        <BookOpen01 className="size-5" aria-hidden="true" />
      </span>
      <span className="text-xl font-semibold tracking-tight text-gray-900">Edufinity</span>
    </a>
  );
}
