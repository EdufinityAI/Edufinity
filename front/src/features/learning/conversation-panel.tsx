import { ArrowUpRight, BookOpen01, MessageChatCircle, Send01 } from "@untitledui/icons";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Course, CourseFile, LearningOption } from "@/api/schemas";
import { EdufinityLogo } from "@/components/branding/edufinity-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TextAreaField } from "@/components/ui/textarea-field";
import type { ConversationMessage } from "@/features/learning/use-learning-conversation";
import { cx } from "@/utils/cx";

type ConversationPanelProps = {
  messages: ConversationMessage[];
  course: Course | null;
  courseFile: CourseFile | null;
  isSending: boolean;
  error: string | null;
  onSubmit: (message: string) => Promise<void>;
  onSelectOption: (option: LearningOption) => Promise<void>;
  resolveCourseFileUrl: (path: string) => string;
};

const starterPrompts = [
  "Teach me Python for data analysis",
  "Help me understand personal finance",
  "Build a learning plan for product design",
];

export function ConversationPanel({
  messages,
  course,
  courseFile,
  isSending,
  error,
  onSubmit,
  onSelectOption,
  resolveCourseFileUrl,
}: ConversationPanelProps) {
  const [draft, setDraft] = useState("");
  const scrollAnchor = useRef<HTMLDivElement>(null);
  const hasMessages = messages.length > 0;
  const latestGenieMessageId = [...messages].reverse().find((message) => message.role === "genie")?.id;

  useEffect(() => {
    scrollAnchor.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, isSending]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const message = draft.trim();
    if (!message || isSending) return;
    setDraft("");
    await onSubmit(message);
  };

  return (
    <section className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-lg">
      {!hasMessages ? (
        <div className="p-5 sm:p-8">
          <div className="mb-6 flex size-12 items-center justify-center rounded-xl bg-brand-50 ring-1 ring-brand-100">
            <MessageChatCircle className="size-6 text-brand-700" />
          </div>
          <form onSubmit={submit}>
            <TextAreaField
              label="Your learning goal"
              value={draft}
              onChange={setDraft}
              placeholder="I want to learn…"
              description="Be as specific or as open-ended as you like. Genie will help shape the path."
              isDisabled={isSending}
              rows={5}
            />
            <div className="mt-4 flex justify-end">
              <Button type="submit" size="lg" iconTrailing={Send01} isLoading={isSending} isDisabled={!draft.trim()}>
                Start learning
              </Button>
            </div>
          </form>

          <div className="mt-6 border-t border-gray-100 pt-5">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500">Try a prompt</p>
            <div className="flex flex-wrap gap-2">
              {starterPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => setDraft(prompt)}
                  className="cursor-pointer rounded-full border border-gray-200 bg-gray-50 px-3 py-2 text-left text-sm font-medium text-gray-600 transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 sm:px-6">
            <div>
              <p className="text-sm font-semibold text-gray-900">Learning with Genie</p>
              <p className="text-xs text-gray-500">Your adaptive course interview</p>
            </div>
            <Badge color="brand">In progress</Badge>
          </div>

          <div className="scrollbar-subtle max-h-[520px] min-h-[360px] space-y-5 overflow-y-auto bg-gray-25 p-4 sm:p-6">
            {messages.map((message) => (
              <article key={message.id} className={cx("flex gap-3", message.role === "learner" && "justify-end")}>
                {message.role === "genie" ? (
                  <EdufinityLogo compact className="mt-0.5 shrink-0" />
                ) : null}
                <div className={cx("max-w-[84%]", message.role === "learner" && "order-first")}>
                  <div
                    className={cx(
                      "rounded-2xl px-4 py-3 text-sm leading-6 shadow-xs whitespace-pre-line",
                      message.role === "genie"
                        ? "rounded-tl-md border border-gray-200 bg-white text-gray-700"
                        : "rounded-tr-md bg-brand-600 text-white",
                    )}
                  >
                    {message.content}
                  </div>
                  {message.role === "genie" && message.options?.length ? (
                    <div className="mt-3 grid gap-2">
                      {message.options.map((option) => (
                        <Button
                          key={option.id}
                          color="secondary"
                          className="h-auto justify-start py-2.5 text-left whitespace-normal"
                          isDisabled={isSending || message.id !== latestGenieMessageId}
                          onPress={() => void onSelectOption(option)}
                        >
                          {option.label}
                        </Button>
                      ))}
                    </div>
                  ) : null}
                </div>
              </article>
            ))}

            {isSending ? (
              <div className="flex items-center gap-3" role="status" aria-label="Genie is thinking">
                <EdufinityLogo compact />
                <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-md border border-gray-200 bg-white px-4 py-3 shadow-xs">
                  {[0, 1, 2].map((dot) => (
                    <span key={dot} className="size-2 animate-bounce rounded-full bg-brand-400" style={{ animationDelay: `${dot * 120}ms` }} />
                  ))}
                </div>
              </div>
            ) : null}

            {course && courseFile ? (
              <div className="rounded-2xl border border-brand-200 bg-brand-50 p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-brand-700 shadow-xs ring-1 ring-brand-100">
                    <BookOpen01 className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Course ready</p>
                    <h3 className="mt-1 truncate text-md font-semibold text-gray-900">{course.title}</h3>
                    <p className="mt-1 text-sm text-gray-600">
                      {course.progress.total_lessons} {course.progress.total_lessons === 1 ? "lesson" : "lessons"}, built around your goal.
                    </p>
                    <a
                      href={resolveCourseFileUrl(courseFile.url)}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 outline-hidden hover:text-brand-800 focus-visible:ring-4 focus-visible:ring-brand-100"
                    >
                      Open interactive course <ArrowUpRight className="size-4" />
                    </a>
                  </div>
                </div>
              </div>
            ) : null}

            <div ref={scrollAnchor} />
          </div>

          <form onSubmit={submit} className="border-t border-gray-200 bg-white p-4 sm:p-5">
            <div className="flex items-end gap-3">
              <TextAreaField
                label="Reply to Genie"
                value={draft}
                onChange={setDraft}
                placeholder="Type your answer…"
                isDisabled={isSending}
                rows={2}
                className="flex-1"
              />
              <Button type="submit" size="lg" iconLeading={Send01} isLoading={isSending} isDisabled={!draft.trim()} aria-label="Send reply" />
            </div>
          </form>
        </>
      )}

      {error ? (
        <div className="border-t border-red-200 bg-error-50 px-5 py-3 text-sm font-medium text-error-700" role="alert">
          {error}
        </div>
      ) : null}
    </section>
  );
}
