import type { AiResponse } from "../../llm/index.js";

type AssistantMessage = {
  role: "user" | "assistant";
  options: AiResponse["options"];
};

type ReplyInput =
  | { user_id: string; message: string; option_id?: never }
  | { user_id: string; option_id: string; message?: never };

export type ResolvedReply = {
  message: string;
  selectedOptionId?: string;
};

export function resolveReply(
  input: ReplyInput,
  history: AssistantMessage[],
): ResolvedReply | null {
  if (input.message !== undefined) {
    return { message: input.message };
  }

  const lastAssistantMessage = [...history]
    .reverse()
    .find(({ role }) => role === "assistant");
  const selectedOption = lastAssistantMessage?.options.find(
    ({ id }) => id === input.option_id,
  );

  if (!selectedOption) return null;

  return {
    message: selectedOption.value,
    selectedOptionId: selectedOption.id,
  };
}
