import { describe, expect, it } from "vitest";
import { isExplicitlyOutOfScope } from "./scope.js";

describe("LLM scope guard", () => {
  it("recognizes requests handled outside the learning domain", () => {
    expect(isExplicitlyOutOfScope("What's the weather tomorrow?")).toBe(true);
  });

  it("allows learning requests", () => {
    expect(isExplicitlyOutOfScope("Teach me how weather forecasts work")).toBe(false);
  });
});
