import type { ComponentType, ReactNode } from "react";
import { Button as AriaButton, type ButtonProps as AriaButtonProps } from "react-aria-components";
import { cx } from "@/utils/cx";

type ButtonColor = "primary" | "secondary" | "tertiary";
type ButtonSize = "sm" | "md" | "lg";
type IconComponent = ComponentType<{ className?: string }>;

type ButtonProps = Omit<AriaButtonProps, "children" | "className"> & {
  children?: ReactNode;
  className?: string;
  color?: ButtonColor;
  size?: ButtonSize;
  iconLeading?: IconComponent;
  iconTrailing?: IconComponent;
  isLoading?: boolean;
};

const colorStyles: Record<ButtonColor, string> = {
  primary:
    "border-brand-600 bg-brand-600 text-white shadow-xs hover:border-brand-700 hover:bg-brand-700 pressed:border-brand-800 pressed:bg-brand-800",
  secondary:
    "border-gray-300 bg-white text-gray-700 shadow-xs hover:bg-gray-50 pressed:bg-gray-100",
  tertiary: "border-transparent bg-transparent text-gray-600 hover:bg-gray-100 hover:text-gray-800 pressed:bg-gray-200",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "min-h-9 gap-1.5 rounded-lg px-3 text-sm",
  md: "min-h-10 gap-2 rounded-lg px-3.5 text-sm",
  lg: "min-h-12 gap-2 rounded-xl px-5 text-md",
};

export function Button({
  children,
  className,
  color = "primary",
  size = "md",
  iconLeading: IconLeading,
  iconTrailing: IconTrailing,
  isLoading = false,
  isDisabled,
  ...props
}: ButtonProps) {
  return (
    <AriaButton
      {...props}
      isDisabled={isDisabled || isLoading}
      className={cx(
        "inline-flex cursor-pointer items-center justify-center border font-semibold outline-hidden transition duration-150",
        "focus-visible:ring-4 focus-visible:ring-brand-100",
        "disabled:cursor-not-allowed disabled:border-gray-200 disabled:bg-gray-100 disabled:text-gray-400 disabled:shadow-none",
        colorStyles[color],
        sizeStyles[size],
        className,
      )}
    >
      {isLoading ? (
        <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />
      ) : IconLeading ? (
        <IconLeading className="size-5 shrink-0" aria-hidden="true" />
      ) : null}
      {children}
      {IconTrailing ? <IconTrailing className="size-5 shrink-0" aria-hidden="true" /> : null}
    </AriaButton>
  );
}
