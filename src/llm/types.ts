import type { z } from "zod";

export type ConversationMessage = {
  role: "user" | "assistant";
  content: string;
};

export interface LlmClient {
  respond(history: ConversationMessage[]): Promise<AiResponse>;
}

export interface StructuredLlmClient {
  generate<T>(
    schema: z.ZodType<T>,
    input: { system: string; prompt: string; maxOutputTokens?: number },
  ): Promise<T>;
}

export type AiResponse = {
  message: string;
  options: Array<{ id: string; label: string; value: string }>;
  ready_to_create_course?: boolean;
};
