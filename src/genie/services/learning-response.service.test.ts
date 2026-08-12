import { describe, expect, it } from "vitest";
import type { LlmClient } from "../../llm.js";
import { CREATE_COURSE_OPTION_ID, respondToLearner } from "./learning-response.service.js";

describe("Genie course handoff option", () => {
  it("adds a create-course option to an in-scope response", async () => {
    const llm: LlmClient = {
      respond: async () => ({
        message: "What do you want to build with Python?",
        options: [{ id: "web", label: "Web app", value: "Build a web app" }],
      }),
    };

    const response = await respondToLearner(
      llm,
      "I want to learn Python",
      [{ role: "user", content: "I want to learn Python" }],
    );

    expect(response.options).toContainEqual({
      id: CREATE_COURSE_OPTION_ID,
      label: "Create interactive course",
      value: "Create my interactive course now",
    });
  });
});
