import { cx } from "@/utils/cx";

export function EdufinityLogo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cx("inline-flex items-center gap-2.5", className)} aria-label="Edufinity">
      <svg viewBox="0 0 40 40" className="size-9 shrink-0" role="img" aria-hidden="true">
        <defs>
          <linearGradient id="edufinity-logo-gradient" x1="7" y1="5" x2="34" y2="36" gradientUnits="userSpaceOnUse">
            <stop stopColor="#9E77ED" />
            <stop offset="1" stopColor="#53389E" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="12" fill="url(#edufinity-logo-gradient)" />
        <path
          d="M11.5 13.25c3.37 0 6.05.77 8.5 2.63v13.37c-2.45-1.86-5.13-2.63-8.5-2.63V13.25Z"
          fill="white"
          fillOpacity=".96"
        />
        <path
          d="M28.5 13.25c-3.37 0-6.05.77-8.5 2.63v13.37c2.45-1.86 5.13-2.63 8.5-2.63V13.25Z"
          fill="white"
          fillOpacity=".78"
        />
        <path d="M20 15.88v13.37" stroke="#6941C6" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
      {!compact ? <span className="text-xl font-bold tracking-[-0.03em] text-gray-900">Edufinity</span> : null}
    </span>
  );
}
