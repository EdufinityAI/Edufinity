import { describe, expect, it } from "vitest";
import { compactHistory, formatConversationTranscript } from "./conversation-history.js";

describe("conversation history", () => {
  it("preserves the opening message and five latest messages", () => {
    const history = Array.from({ length: 8 }, (_, index) => ({
      role: index % 2 === 0 ? "user" as const : "assistant" as const,
      content: `${index}`.repeat(700),
    }));

    const compacted = compactHistory(history);

    expect(compacted).toHaveLength(6);
    expect(compacted.map(({ content }) => content[0])).toEqual(["0", "3", "4", "5", "6", "7"]);
    expect(compacted.every(({ content }) => content.length === 600)).toBe(true);
  });

  it("formats compact messages for the Genie prompt", () => {
    expect(formatConversationTranscript([
      { role: "user", content: "Teach me TypeScript" },
      { role: "assistant", content: "What do you know already?" },
    ])).toBe("U:Teach me TypeScript\nG:What do you know already?");
  });
});
