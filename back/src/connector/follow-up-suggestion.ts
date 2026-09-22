import { createHash } from "node:crypto";
import type { CoursePlan } from "../teacher/course.schema.js";

export type FollowUpSuggestion = CoursePlan["follow_up_courses"][number];
export type FollowUpOption = FollowUpSuggestion & { id: string };

export function toFollowUpOption(suggestion: FollowUpSuggestion): FollowUpOption {
  const fingerprint = [
    suggestion.title,
    suggestion.level,
    suggestion.outcome,
    suggestion.learning_request,
  ].join("\u001f");
  const digest = createHash("sha256").update(fingerprint).digest("hex").slice(0, 16);

  return { ...suggestion, id: `suggestion_${digest}` };
}
