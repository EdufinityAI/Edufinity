import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SignInPage } from "@/auth/sign-in-page";
import { SignUpPage } from "@/auth/sign-up-page";

vi.mock("@clerk/react", () => ({
  SignIn: ({ path, signUpUrl }: { path?: string; signUpUrl?: string }) => (
    <div data-testid="clerk-sign-in" data-path={path} data-companion-url={signUpUrl}>
      Clerk sign in
    </div>
  ),
  SignUp: ({ path, signInUrl }: { path?: string; signInUrl?: string }) => (
    <div data-testid="clerk-sign-up" data-path={path} data-companion-url={signInUrl}>
      Clerk sign up
    </div>
  ),
}));

describe("Clerk authentication views", () => {
  it("renders the branded sign-in view with links to sign up", () => {
    render(<SignInPage />);

    const clerkView = screen.getByTestId("clerk-sign-in");
    expect(clerkView).toHaveAttribute("data-path", "/sign-in");
    expect(clerkView).toHaveAttribute("data-companion-url", "/sign-up");
    expect(screen.getAllByLabelText("Edufinity")).not.toHaveLength(0);
    expect(screen.getByRole("navigation", { name: "Edufinity legal and support" })).toHaveTextContent(
      "2026 Edufinity Support - Privacy - Terms",
    );
  });

  it("renders the branded sign-up view with links to sign in", () => {
    render(<SignUpPage />);

    const clerkView = screen.getByTestId("clerk-sign-up");
    expect(clerkView).toHaveAttribute("data-path", "/sign-up");
    expect(clerkView).toHaveAttribute("data-companion-url", "/sign-in");
    expect(screen.getAllByLabelText("Edufinity")).not.toHaveLength(0);
    expect(screen.getByRole("navigation", { name: "Edufinity legal and support" })).toHaveTextContent(
      "2026 Edufinity Support - Privacy - Terms",
    );
  });
});
