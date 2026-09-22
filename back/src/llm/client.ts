import type { AppConfig } from "../config.js";
import { createGenieClient } from "./genie-client.js";
import { createLanguageModel } from "./model.js";
import { createStructuredLlmClient } from "./structured-client.js";
import type { LlmClient, StructuredLlmClient } from "./types.js";

export function createLlmClient(config: AppConfig): LlmClient & StructuredLlmClient {
  const structuredClient = createStructuredLlmClient(
    createLanguageModel(config),
    config.LLM_REQUEST_TIMEOUT_MS ?? 90_000,
  );
  const genieClient = createGenieClient(structuredClient);

  return { ...structuredClient, ...genieClient };
}
