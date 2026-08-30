import { describe, expect, it } from "vitest";
import { aiResponseSchema } from "./response.js";

describe("AI response schema", () => {
  it("accepts the four options allowed by the Genie prompt", () => {
    const response = aiResponseSchema.parse({
      message: "What would you like to learn Python for?",
      options: ["web", "data", "automation", "explore"].map((id) => ({
        id,
        label: id,
        value: id,
      })),
    });

    expect(response.options).toHaveLength(4);
    expect(response.ready_to_create_course).toBe(false);
  });
});
