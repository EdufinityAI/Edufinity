import { aiResponseSchema } from "./response.js";
import type { ConversationMessage, LlmClient, StructuredLlmClient } from "./types.js";

export const OUT_OF_SCOPE_RESPONSE = "This out of my scope, let's focus on learning stuff.";

const systemPrompt = `You are Edufinity Genie, a concise learning guide. Discuss only learning, skills, study plans, and educational projects. For anything else, reply exactly "${OUT_OF_SCOPE_RESPONSE}" with no options. Ask one short useful question about the learner's goal, level, interests, time, or understanding. Use 2-4 short options only when helpful. Never claim mastery without evidence.`;

export function createGenieClient(llm: StructuredLlmClient): LlmClient {
  return {
    async respond(history) {
      const transcript = compactHistory(history)
        .map(({ role, content }) => `${role === "user" ? "U" : "G"}:${content}`)
        .join("\n");

      return llm.generate(aiResponseSchema, {
        system: systemPrompt,
        prompt: `${transcript}\nNext response.`,
        maxOutputTokens: 280,
      });
    },
  };
}

export function isExplicitlyOutOfScope(message: string) {
  return /\b(?:what(?:'s| is)?\s+(?:the\s+)?weather|weather\s+(?:like|today|tomorrow)|forecast|temperature\s+(?:today|outside)|is it\s+(?:raining|sunny))\b/i.test(message);
}

export function compactHistory(history: ConversationMessage[]): ConversationMessage[] {
  const selected = history.length <= 6 ? history : [history[0], ...history.slice(-5)];
  return selected.map(({ role, content }) => ({ role, content: content.slice(0, 600) }));
}
