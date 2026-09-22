import { BookOpen01 } from "@untitledui/icons";
import { Link } from "react-router";

export function EdufinityLogo({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  return (
    <Link
      to="/"
      aria-label="Edufinity home"
      className="inline-flex items-center gap-2.5 outline-none"
    >
      <span className={`inline-flex size-8 items-center justify-center rounded-md ${light ? "bg-white/10 text-white ring-1 ring-white/20" : "bg-brand-600 text-white"}`}>
        <BookOpen01 className="size-[18px]" aria-hidden="true" />
      </span>
      {!compact && <span className={`text-[19px] font-semibold tracking-[-0.02em] ${light ? "text-white" : "text-gray-900"}`}>Edufinity</span>}
    </Link>
  );
}
