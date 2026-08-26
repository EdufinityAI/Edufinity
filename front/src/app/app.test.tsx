import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "@/app/app";

describe("App", () => {
  it("renders the frontend foundation message", () => {
    render(<App />);

    expect(screen.getByRole("heading", { name: "Hello from Edufinity" })).toBeInTheDocument();
    expect(screen.getByLabelText("Edufinity home")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Edufinity legal and support" })).toHaveTextContent(
      "2026 Edufinity Support - Privacy - Terms",
    );
  });
});
