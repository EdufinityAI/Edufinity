import { generateObject, type LanguageModel } from "ai";
import { normalizeLlmError } from "./error.js";
import { createStructuredOutputRepair } from "./structured-output-repair.js";
import type { StructuredLlmClient } from "./types.js";

export function createStructuredLlmClient(model: LanguageModel, timeoutMs = 90_000): StructuredLlmClient {
  return {
    async generate(schema, input) {
      const abortSignal = AbortSignal.timeout(timeoutMs);
      try {
        const result = await generateObject({
          model,
          schema,
          reasoning: "none",
          maxRetries: 1,
          abortSignal,
          repairText: createStructuredOutputRepair(model, input, abortSignal),
          ...input,
        });
        return result.object;
      } catch (error) {
        throw normalizeLlmError(error);
      }
    },
  };
}
