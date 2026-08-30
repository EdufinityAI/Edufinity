import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import type { LanguageModel } from "ai";
import type { AppConfig } from "../config.js";

export function createLanguageModel(config: AppConfig): LanguageModel {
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
}
