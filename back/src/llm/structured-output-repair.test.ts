import { describe, expect, it } from "vitest";
import { extractJsonObject } from "./structured-output-repair.js";

describe("structured output repair", () => {
  it("extracts JSON from a fenced repair response", () => {
    expect(extractJsonObject("```json\n{\"items\":[1,2,3]}\n```"))
      .toBe('{"items":[1,2,3]}');
  });

  it("returns null when a repair response contains no object", () => {
    expect(extractJsonObject("I could not repair the response.")).toBeNull();
  });
});
