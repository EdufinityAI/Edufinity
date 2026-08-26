import { formatConversationTranscript } from "./conversation-history.js";
import { GENIE_SYSTEM_PROMPT } from "./genie-prompt.js";
import { aiResponseSchema } from "./response.js";
import type { LlmClient, StructuredLlmClient } from "./types.js";

export function createGenieClient(llm: StructuredLlmClient): LlmClient {
  return {
    async respond(history) {
      return llm.generate(aiResponseSchema, {
        system: GENIE_SYSTEM_PROMPT,
        prompt: `${formatConversationTranscript(history)}\nNext response.`,
        maxOutputTokens: 280,
      });
    },
  };
}
