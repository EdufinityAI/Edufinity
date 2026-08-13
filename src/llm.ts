import { generateObject } from "ai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { z } from "zod";
import type { AppConfig } from "./config.js";
import { normalizeLlmError } from "./llm.error.js";

export const aiResponseSchema = z.object({
  message: z.string().min(1).max(600),
  options: z.array(z.object({
    id: z.string().regex(/^[a-z0-9_-]{1,50}$/),
    label: z.string().min(1).max(100),
    value: z.string().min(1).max(200),
  })).max(4).default([]),
});

export type AiResponse = z.infer<typeof aiResponseSchema>;

export const OUT_OF_SCOPE_RESPONSE = "This out of my scope, let's focus on learning stuff.";

export function isExplicitlyOutOfScope(message: string) {
  return /\b(?:what(?:'s| is)?\s+(?:the\s+)?weather|weather\s+(?:like|today|tomorrow)|forecast|temperature\s+(?:today|outside)|is it\s+(?:raining|sunny))\b/i.test(message);
}

const systemPrompt = `You are Edufinity Genie, a concise learning guide. Discuss only learning, skills, study plans, and educational projects. For anything else, reply exactly "${OUT_OF_SCOPE_RESPONSE}" with no options. Ask one short useful question about the learner's goal, level, interests, time, or understanding. Use 2-4 short options only when helpful. Never claim mastery without evidence.`;

export interface LlmClient {
  respond(history: Array<{ role: "user" | "assistant"; content: string }>): Promise<AiResponse>;
}

export interface StructuredLlmClient {
  generate<T>(
    schema: z.ZodType<T>,
    input: { system: string; prompt: string; maxOutputTokens?: number },
  ): Promise<T>;
}

export function createLlmClient(config: AppConfig): LlmClient & StructuredLlmClient {
  const model = (() => {
    switch (config.LLM_PROVIDER) {
      case "openai":
        if (!config.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY is required when LLM_PROVIDER=openai");
        return createOpenAI({ apiKey: config.OPENAI_API_KEY })(config.LLM_MODEL);
      case "anthropic":
        if (!config.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY is required when LLM_PROVIDER=anthropic");
        return createAnthropic({ apiKey: config.ANTHROPIC_API_KEY })(config.LLM_MODEL);
      case "google":
        if (!config.GOOGLE_GENERATIVE_AI_API_KEY) throw new Error("GOOGLE_GENERATIVE_AI_API_KEY is required when LLM_PROVIDER=google");
        return createGoogleGenerativeAI({ apiKey: config.GOOGLE_GENERATIVE_AI_API_KEY })(config.LLM_MODEL);
      case "openai-compatible":
        if (!config.LLM_API_KEY) throw new Error("LLM_API_KEY is required when LLM_PROVIDER=openai-compatible");
        return createOpenAI({ apiKey: config.LLM_API_KEY, baseURL: config.LLM_BASE_URL })(config.LLM_MODEL);
    }
  })();

  const generate: StructuredLlmClient["generate"] = async (schema, input) => {
    try {
      const result = await generateObject({ model, schema, reasoning: "none", maxRetries: 1, ...input });
      return result.object;
    } catch (error) {
      throw normalizeLlmError(error);
    }
  };

  return {
    generate,
    async respond(history) {
      const transcript = compactHistory(history)
        .map(({ role, content }) => `${role === "user" ? "U" : "G"}:${content}`)
        .join("\n");
      return generate(aiResponseSchema, {
        system: systemPrompt,
        prompt: `${transcript}\nNext response.`,
        maxOutputTokens: 280,
      });
    },
  };
}

function compactHistory(history: Array<{ role: "user" | "assistant"; content: string }>) {
  const selected = history.length <= 6
    ? history
    : [history[0], ...history.slice(-5)];
  return selected.map(({ role, content }) => ({ role, content: content.slice(0, 600) }));
}
