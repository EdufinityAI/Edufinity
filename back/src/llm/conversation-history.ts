import type { ConversationMessage } from "./types.js";

const MAX_HISTORY_MESSAGES = 6;
const MAX_MESSAGE_LENGTH = 600;

export function compactHistory(history: ConversationMessage[]): ConversationMessage[] {
  const selected = history.length <= MAX_HISTORY_MESSAGES
    ? history
    : [history[0], ...history.slice(-(MAX_HISTORY_MESSAGES - 1))];

  return selected.map(({ role, content }) => ({
    role,
    content: content.slice(0, MAX_MESSAGE_LENGTH),
  }));
}

export function formatConversationTranscript(history: ConversationMessage[]): string {
  return compactHistory(history)
    .map(({ role, content }) => `${role === "user" ? "U" : "G"}:${content}`)
    .join("\n");
}
