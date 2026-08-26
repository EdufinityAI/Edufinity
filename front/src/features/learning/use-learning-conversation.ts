import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/api/api-error";
import type { AiResponse, Course, CourseFile, LearningOption } from "@/api/schemas";
import type { DiscussionService } from "@/services/discussion-service";

export type ConversationMessage = {
  id: string;
  role: "learner" | "genie";
  content: string;
  options?: LearningOption[];
};

type LearningConversationDependencies = {
  discussionService: DiscussionService;
  learnerId: string;
};

export function useLearningConversation({ discussionService, learnerId }: LearningConversationDependencies) {
  const [discussionId, setDiscussionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [course, setCourse] = useState<Course | null>(null);
  const [courseFile, setCourseFile] = useState<CourseFile | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const activeRequest = useRef<AbortController | null>(null);

  useEffect(() => () => activeRequest.current?.abort(), []);

  const addAiResponse = useCallback((response: AiResponse) => {
    setMessages((current) => [
      ...current,
      {
        id: response.message_id,
        role: "genie",
        content: response.message,
        options: response.options,
      },
    ]);
  }, []);

  const runRequest = useCallback(async (request: (signal: AbortSignal) => Promise<void>) => {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    setIsSending(true);
    setError(null);

    try {
      await request(controller.signal);
    } catch (requestError) {
      if (controller.signal.aborted) return;
      setError(toFriendlyError(requestError));
    } finally {
      if (activeRequest.current === controller) {
        activeRequest.current = null;
        setIsSending(false);
      }
    }
  }, []);

  const submitMessage = useCallback(async (message: string) => {
    const trimmedMessage = message.trim();
    if (!trimmedMessage || isSending) return;

    setMessages((current) => [
      ...current,
      { id: crypto.randomUUID(), role: "learner", content: trimmedMessage },
    ]);

    await runRequest(async (signal) => {
      if (!discussionId) {
        const response = await discussionService.start(learnerId, trimmedMessage, signal);
        setDiscussionId(response.discussion.id);
        addAiResponse(response.ai_response);
        return;
      }

      const response = await discussionService.replyWithMessage(
        discussionId,
        learnerId,
        trimmedMessage,
        signal,
      );
      addAiResponse(response.ai_response);
      if (response.course) setCourse(response.course);
      if (response.file) setCourseFile(response.file);
    });
  }, [addAiResponse, discussionId, discussionService, isSending, learnerId, runRequest]);

  const selectOption = useCallback(async (option: LearningOption) => {
    if (!discussionId || isSending) return;

    setMessages((current) => [
      ...current,
      { id: crypto.randomUUID(), role: "learner", content: option.label },
    ]);

    await runRequest(async (signal) => {
      const response = await discussionService.replyWithOption(
        discussionId,
        learnerId,
        option.id,
        signal,
      );
      addAiResponse(response.ai_response);
      if (response.course) setCourse(response.course);
      if (response.file) setCourseFile(response.file);
    });
  }, [addAiResponse, discussionId, discussionService, isSending, learnerId, runRequest]);

  const reset = useCallback(() => {
    activeRequest.current?.abort();
    activeRequest.current = null;
    setDiscussionId(null);
    setMessages([]);
    setCourse(null);
    setCourseFile(null);
    setError(null);
    setIsSending(false);
  }, []);

  const resolveCourseFileUrl = useCallback(
    (path: string) => discussionService.resolveCourseFileUrl(path),
    [discussionService],
  );

  return {
    messages,
    course,
    courseFile,
    isSending,
    error,
    hasStarted: discussionId !== null,
    submitMessage,
    selectOption,
    reset,
    resolveCourseFileUrl,
  };
}

function toFriendlyError(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return "Something unexpected happened. Please try again.";
}
