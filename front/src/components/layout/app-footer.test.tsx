import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppFooter } from "@/components/layout/app-footer";

describe("AppFooter", () => {
  it("renders the required Edufinity footer content", () => {
    render(<AppFooter />);

    expect(screen.getByRole("navigation", { name: /edufinity legal and support/i })).toHaveTextContent(
      "2026 Edufinity Support - Privacy - Terms",
    );
  });
});
