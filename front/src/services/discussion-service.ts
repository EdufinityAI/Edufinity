import {
  replyToDiscussionResponseSchema,
  startDiscussionResponseSchema,
  type ReplyToDiscussionResponse,
  type StartDiscussionResponse,
} from "@/api/schemas";
import type { ApiClient } from "@/api/api-client";

export class DiscussionService {
  constructor(private readonly api: ApiClient) {}

  start(userId: string, message: string, signal?: AbortSignal): Promise<StartDiscussionResponse> {
    return this.api.request("/v1/discussions/start_discussion", {
      method: "POST",
      body: { user_id: userId, message },
      parser: (payload) => startDiscussionResponseSchema.parse(payload),
      signal,
    });
  }

  replyWithMessage(
    discussionId: string,
    userId: string,
    message: string,
    signal?: AbortSignal,
  ): Promise<ReplyToDiscussionResponse> {
    return this.reply(discussionId, { user_id: userId, message }, signal);
  }

  replyWithOption(
    discussionId: string,
    userId: string,
    optionId: string,
    signal?: AbortSignal,
  ): Promise<ReplyToDiscussionResponse> {
    return this.reply(discussionId, { user_id: userId, option_id: optionId }, signal);
  }

  resolveCourseFileUrl(path: string): string {
    return this.api.resolveUrl(path);
  }

  private reply(
    discussionId: string,
    body: { user_id: string; message: string } | { user_id: string; option_id: string },
    signal?: AbortSignal,
  ): Promise<ReplyToDiscussionResponse> {
    return this.api.request(`/v1/discussions/${encodeURIComponent(discussionId)}/reply`, {
      method: "POST",
      body,
      parser: (payload) => replyToDiscussionResponseSchema.parse(payload),
      signal,
    });
  }
}
