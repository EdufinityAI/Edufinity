import { generateObject, type LanguageModel } from "ai";
import { normalizeLlmError } from "./error.js";
import { createStructuredOutputRepair } from "./structured-output-repair.js";
import type { StructuredLlmClient } from "./types.js";

export function createStructuredLlmClient(model: LanguageModel): StructuredLlmClient {
  return {
    async generate(schema, input) {
      try {
        const result = await generateObject({
          model,
          schema,
          reasoning: "none",
          maxRetries: 1,
          repairText: createStructuredOutputRepair(model, input),
          ...input,
        });
        return result.object;
      } catch (error) {
        throw normalizeLlmError(error);
      }
    },
  };
}
