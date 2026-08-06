import { generateObject } from "ai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { z } from "zod";
import type { AppConfig } from "./config.js";

export const aiResponseSchema = z.object({
  message: z.string().min(1).max(1200),
  options: z.array(z.object({
    id: z.string().regex(/^[a-z0-9_-]{1,50}$/),
    label: z.string().min(1).max(100),
    value: z.string().min(1).max(300),
  })).max(4).default([]),
});

export type AiResponse = z.infer<typeof aiResponseSchema>;

export const OUT_OF_SCOPE_RESPONSE = "This out of my scope, let's focus on learning stuff.";

export function isExplicitlyOutOfScope(message: string) {
  return /\b(?:what(?:'s| is)?\s+(?:the\s+)?weather|weather\s+(?:like|today|tomorrow)|forecast|temperature\s+(?:today|outside)|is it\s+(?:raining|sunny))\b/i.test(message);
}

const systemPrompt = `You are Edufinity's learning-path guide. Your scope is exclusively learning: skills, education, study plans, career development through learning, and learning projects.

If a request is outside that scope (weather, politics, general chat, shopping, etc.), reply exactly: "This is outside my scope—let's focus on learning stuff." and return no options.

Be concise, supportive, practical, and ask only one useful next question at a time. Personalize questions toward the learner's goal, current background, interests, available time, and evidence of understanding. Do not claim the learner has mastered something without assessing it. When a clear multiple-choice answer would help, provide 2–4 options. Each option must be short, distinct, and include an id, label, and value. Never use options unless they meaningfully reduce ambiguity.`;

export interface LlmClient {
  respond(history: Array<{ role: "user" | "assistant"; content: string }>): Promise<AiResponse>;
}

export function createLlmClient(config: AppConfig): LlmClient {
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

  return {
    async respond(history) {
      const transcript = history.map(({ role, content }) => `${role === "user" ? "Learner" : "Guide"}: ${content}`).join("\n\n");
      const result = await generateObject({
        model,
        schema: aiResponseSchema,
        system: `${systemPrompt}\n\nFor any non-learning request, return exactly "${OUT_OF_SCOPE_RESPONSE}" with no options.`,
        prompt: `Discussion so far:\n${transcript}\n\nReturn the next guide response.`,
      });
      return result.object;
    },
  };
}
