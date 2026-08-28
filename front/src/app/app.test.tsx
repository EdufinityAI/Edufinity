import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { App } from "@/app/app";

vi.mock("@clerk/react", () => ({
  Show: ({ children }: { children: ReactNode }) => <>{children}</>,
  UserButton: () => <div aria-label="User account" />,
  SignIn: ({ path, signUpUrl }: { path?: string; signUpUrl?: string }) => (
    <div data-testid="clerk-sign-in" data-path={path} data-companion-url={signUpUrl}>
      Sign in
    </div>
  ),
  SignUp: ({ path, signInUrl }: { path?: string; signInUrl?: string }) => (
    <div data-testid="clerk-sign-up" data-path={path} data-companion-url={signInUrl}>
      Sign up
    </div>
  ),
}));

describe("App", () => {
  it("renders the frontend foundation message", () => {
    renderRoute("/");

    expect(screen.getByRole("heading", { name: "Hello from Edufinity" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/sign-in");
    expect(screen.getByRole("link", { name: "Sign up" })).toHaveAttribute("href", "/sign-up");
    expect(screen.getByLabelText("Edufinity home")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Edufinity legal and support" })).toHaveTextContent(
      "2026 Edufinity Support - Privacy - Terms",
    );
  });

  it("renders the Clerk sign-in view inside the Edufinity shell", () => {
    renderRoute("/sign-in");

    expect(screen.getByTestId("clerk-sign-in")).toHaveAttribute("data-path", "/sign-in");
    expect(screen.getByTestId("clerk-sign-in")).toHaveAttribute("data-companion-url", "/sign-up");
    expect(screen.getByLabelText("Edufinity home")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Edufinity legal and support" })).toHaveTextContent(
      "2026 Edufinity Support - Privacy - Terms",
    );
  });

  it("renders the Clerk sign-up view inside the Edufinity shell", () => {
    renderRoute("/sign-up");

    expect(screen.getByTestId("clerk-sign-up")).toHaveAttribute("data-path", "/sign-up");
    expect(screen.getByTestId("clerk-sign-up")).toHaveAttribute("data-companion-url", "/sign-in");
    expect(screen.getByLabelText("Edufinity home")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Edufinity legal and support" })).toHaveTextContent(
      "2026 Edufinity Support - Privacy - Terms",
    );
  });
});

function renderRoute(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}
