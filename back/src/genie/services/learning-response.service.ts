import {
  isExplicitlyOutOfScope,
  OUT_OF_SCOPE_RESPONSE,
  type AiResponse,
  type LlmClient,
} from "../../llm/index.js";

type ConversationMessage = {
  role: "user" | "assistant";
  content: string;
};

type StoredAssistantMessage = {
  id: string;
  content: string;
  options: unknown;
  createdAt: string;
};

export const CREATE_COURSE_OPTION_ID = "create_course";
const createCourseOption = {
  id: CREATE_COURSE_OPTION_ID,
  label: "Create interactive course",
  value: "Create my interactive course now",
};

export async function respondToLearner(
  llm: LlmClient,
  latestMessage: string,
  history: ConversationMessage[],
): Promise<AiResponse> {
  if (isExplicitlyOutOfScope(latestMessage)) {
    return { message: OUT_OF_SCOPE_RESPONSE, options: [], ready_to_create_course: false };
  }

  const response = await llm.respond(history);
  if (response.ready_to_create_course) {
    return { ...response, options: [] };
  }

  const learnerOptions = response.options.filter(
    ({ id }) => id !== CREATE_COURSE_OPTION_ID,
  );

  return {
    ...response,
    options: [...learnerOptions.slice(0, 3), createCourseOption],
  };
}

export function isCourseCreationRequest(message: string): boolean {
  return /\b(?:create|generate|build|make)\b[\s\S]{0,40}\b(?:course|lesson|learning program)\b/i.test(message);
}

export function toAiResponse(message: StoredAssistantMessage) {
  return {
    message_id: message.id,
    message: message.content,
    options: message.options,
    created_at: message.createdAt,
  };
}
