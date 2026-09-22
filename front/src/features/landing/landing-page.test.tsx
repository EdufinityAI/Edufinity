import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { LandingPage } from "@/features/landing/landing-page";

describe("LandingPage", () => {
  it("presents one clear primary learning action and an explanation of the flow", () => {
    render(<MemoryRouter><LandingPage /></MemoryRouter>);

    expect(screen.getByRole("heading", { level: 1, name: /learn a subject by building your own course/i })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /create a learning path|get started/i })).not.toHaveLength(0);
    expect(screen.getByRole("heading", { name: /shorter route from curiosity/i })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: /legal and support/i })).toBeInTheDocument();
  });
});
