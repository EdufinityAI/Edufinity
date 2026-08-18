import type { AppConfig } from "./config.js";
import { createGenieClient } from "./llm/genie-client.js";
import { createLanguageModel } from "./llm/model.js";
import { createStructuredLlmClient } from "./llm/structured-client.js";
import type { LlmClient, StructuredLlmClient } from "./llm/types.js";

export { OUT_OF_SCOPE_RESPONSE, compactHistory, isExplicitlyOutOfScope } from "./llm/genie-client.js";
export { createLanguageModel } from "./llm/model.js";
export { aiResponseSchema } from "./llm/response.js";
export { createStructuredLlmClient } from "./llm/structured-client.js";
export type { AiResponse, ConversationMessage, LlmClient, StructuredLlmClient } from "./llm/types.js";

export function createLlmClient(config: AppConfig): LlmClient & StructuredLlmClient {
  const structuredClient = createStructuredLlmClient(createLanguageModel(config));
  return { ...structuredClient, ...createGenieClient(structuredClient) };
}
