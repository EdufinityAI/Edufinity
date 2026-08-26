import type { ReactNode } from "react";
import { cx } from "@/utils/cx";

type BadgeColor = "brand" | "gray" | "success" | "error";

const colorStyles: Record<BadgeColor, string> = {
  brand: "bg-brand-50 text-brand-700 ring-brand-200",
  gray: "bg-gray-50 text-gray-700 ring-gray-200",
  success: "bg-success-50 text-success-700 ring-green-200",
  error: "bg-error-50 text-error-700 ring-red-200",
};

export function Badge({ children, color = "gray" }: { children: ReactNode; color?: BadgeColor }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset", colorStyles[color])}>
      {children}
    </span>
  );
}
