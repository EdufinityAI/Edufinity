import { generateObject, type LanguageModel } from "ai";
import { normalizeLlmError } from "../llm.error.js";
import type { StructuredLlmClient } from "./types.js";

export function createStructuredLlmClient(model: LanguageModel): StructuredLlmClient {
  return {
    async generate(schema, input) {
      try {
        const result = await generateObject({ model, schema, reasoning: "none", maxRetries: 1, ...input });
        return result.object;
      } catch (error) {
        throw normalizeLlmError(error);
      }
    },
  };
}
