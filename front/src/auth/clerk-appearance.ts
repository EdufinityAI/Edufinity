import type { SignInProps } from "@clerk/react/types";

type Appearance = NonNullable<SignInProps["appearance"]>;

export const clerkAppearance: Appearance = {
  variables: {
    colorPrimary: "#7f56d9",
    colorBackground: "#ffffff",
    colorForeground: "#101828",
    colorMutedForeground: "#475467",
    colorInput: "#ffffff",
    colorInputForeground: "#101828",
    borderRadius: "0.375rem",
    fontFamily: '"Inter", "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  },
  elements: {
    rootBox: "w-full",
    cardBox: "w-full shadow-none",
    card: "w-full border-0 bg-transparent p-0 shadow-none",
    socialButtonsBlockButton: "border-gray-300 shadow-none hover:bg-gray-50",
    formButtonPrimary: "bg-brand-600 shadow-none hover:bg-brand-700",
    footerActionLink: "text-brand-700 hover:text-brand-800",
  },
};
