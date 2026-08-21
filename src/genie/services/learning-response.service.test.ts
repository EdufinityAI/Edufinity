import { describe, expect, it } from "vitest";
import type { LlmClient } from "../../llm/index.js";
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

  it("removes options when Genie decides it has enough context", async () => {
    const llm: LlmClient = {
      respond: async () => ({
        message: "I have enough detail to create your course.",
        options: [{ id: "extra", label: "Extra question", value: "Answer another question" }],
        ready_to_create_course: true,
      }),
    };

    const response = await respondToLearner(
      llm,
      "I am a beginner and want to automate weekly reports with Python",
      [{ role: "user", content: "I am a beginner and want to automate weekly reports with Python" }],
    );

    expect(response).toMatchObject({
      ready_to_create_course: true,
      options: [],
    });
  });

  it("replaces a model-generated reserved option with the canonical handoff", async () => {
    const llm: LlmClient = {
      respond: async () => ({
        message: "Choose the next step.",
        options: [{
          id: CREATE_COURSE_OPTION_ID,
          label: "Untrusted label",
          value: "Untrusted value",
        }],
        ready_to_create_course: false,
      }),
    };

    const response = await respondToLearner(
      llm,
      "I want to learn Python",
      [{ role: "user", content: "I want to learn Python" }],
    );

    expect(response.options).toEqual([{
      id: CREATE_COURSE_OPTION_ID,
      label: "Create interactive course",
      value: "Create my interactive course now",
    }]);
  });
});
