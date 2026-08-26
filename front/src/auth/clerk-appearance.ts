import type { SignInProps } from "@clerk/react/types";

type Appearance = NonNullable<SignInProps["appearance"]>;

export const clerkAppearance: Appearance = {
  variables: {
    colorPrimary: "#6941c6",
    colorBackground: "#ffffff",
    colorForeground: "#101828",
    colorMutedForeground: "#475467",
    colorInput: "#ffffff",
    colorInputForeground: "#101828",
    borderRadius: "0.75rem",
    fontFamily: '"Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  },
  elements: {
    rootBox: "w-full",
    cardBox: "w-full shadow-none",
    card: "w-full border-0 bg-transparent p-0 shadow-none",
    headerTitle: "text-gray-900",
    headerSubtitle: "text-gray-600",
    socialButtonsBlockButton: "border-gray-300 shadow-xs hover:bg-gray-50",
    formFieldInput: "border-gray-300 shadow-xs focus:border-brand-500 focus:ring-brand-100",
    formButtonPrimary: "bg-brand-600 shadow-xs hover:bg-brand-700",
    footerActionLink: "text-brand-700 hover:text-brand-800",
    identityPreviewEditButton: "text-brand-700",
  },
};
