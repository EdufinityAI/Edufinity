import { describe, expect, it } from "vitest";
import { compactHistory, createGenieClient } from "./genie-client.js";
import type { StructuredLlmClient } from "./types.js";

describe("Genie LLM client", () => {
  it("preserves the opening message and five latest messages in a compact transcript", () => {
    const history = Array.from({ length: 8 }, (_, index) => ({
      role: index % 2 === 0 ? "user" as const : "assistant" as const,
      content: `${index}`.repeat(700),
    }));

    const compacted = compactHistory(history);

    expect(compacted).toHaveLength(6);
    expect(compacted.map(({ content }) => content[0])).toEqual(["0", "3", "4", "5", "6", "7"]);
    expect(compacted.every(({ content }) => content.length === 600)).toBe(true);
  });

  it("delegates a bounded, structured Genie request", async () => {
    let input: Parameters<StructuredLlmClient["generate"]>[1] | undefined;
    const structuredClient: StructuredLlmClient = {
      async generate<T>(
        _schema: Parameters<StructuredLlmClient["generate"]>[0],
        request: Parameters<StructuredLlmClient["generate"]>[1],
      ) {
        input = request;
        return { message: "What would you like to learn?", options: [] } as T;
      },
    };

    const response = await createGenieClient(structuredClient).respond([
      { role: "user", content: "Teach me TypeScript" },
    ]);

    expect(response.message).toBe("What would you like to learn?");
    expect(input).toMatchObject({
      prompt: "U:Teach me TypeScript\nNext response.",
      maxOutputTokens: 280,
    });
    expect(input?.system).toContain("provide 2-3 options that directly answer that exact question");
    expect(input?.system).toContain("self-contained first-person learner reply");
    expect(input?.system).toContain('Never use the reserved id "create_course"');
    expect(input?.system).toContain("Set ready_to_create_course to true as soon as");
    expect(input?.system).toContain("Do not keep questioning merely to collect them");
  });
});
