import { generateText, type LanguageModel } from "ai";

type RepairContext = {
  system: string;
  prompt: string;
  maxOutputTokens?: number;
};

type RepairInput = {
  text: string;
  error: Error;
};

const repairSystemPrompt = `Repair a structured JSON response that failed schema validation. Return only one complete JSON object with no markdown or commentary.

- Correct every issue named in the validation error.
- Preserve valid content and the original requested identifiers and activity type.
- Populate required arrays and fields; never replace required content with empty placeholders.
- Respect all numeric minimums, maximums, references, and uniqueness constraints.
- Keep the repaired response compact.`;

export function createStructuredOutputRepair(
  model: LanguageModel,
  context: RepairContext,
  abortSignal?: AbortSignal,
) {
  return async ({ text, error }: RepairInput): Promise<string | null> => {
    const result = await generateText({
      model,
      abortSignal,
      reasoning: "none",
      maxRetries: 1,
      maxOutputTokens: Math.max(800, context.maxOutputTokens ?? 1_200),
      system: repairSystemPrompt,
      prompt: JSON.stringify({
        original_system_requirements: context.system,
        original_request: context.prompt,
        validation_error: error.message.slice(0, 4_000),
        invalid_response: text,
      }),
    });

    return extractJsonObject(result.text);
  };
}

export function extractJsonObject(text: string): string | null {
  const trimmed = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  return start >= 0 && end > start ? trimmed.slice(start, end + 1) : null;
}
