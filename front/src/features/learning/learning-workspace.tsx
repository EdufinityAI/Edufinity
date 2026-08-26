import { BookOpen01, CheckCircle, Lightbulb01, ShieldTick, Stars01, Zap } from "@untitledui/icons";
import { useEffect } from "react";
import { services } from "@/app/dependencies";
import { ConversationPanel } from "@/features/learning/conversation-panel";
import { useLearningConversation } from "@/features/learning/use-learning-conversation";

const learningSteps = [
  { icon: Lightbulb01, title: "Share your goal", description: "Start broad or get specific. Genie asks only what matters." },
  { icon: Stars01, title: "Choose your style", description: "Quick, drill, or deep—your course adapts to how you learn." },
  { icon: BookOpen01, title: "Learn interactively", description: "Open a focused course with activities and knowledge checks." },
];

export function LearningWorkspace({ onResetReady }: { onResetReady: (reset: () => void) => void }) {
  const learnerId = services.learnerIdentity.getOrCreate();
  const conversation = useLearningConversation({
    discussionService: services.discussions,
    learnerId,
  });

  useEffect(() => {
    onResetReady(conversation.reset);
  }, [conversation.reset, onResetReady]);

  return (
    <main id="top" className="relative flex-1 overflow-hidden">
      <div className="page-grid pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="pointer-events-none absolute -top-24 left-[5%] size-80 rounded-full bg-brand-200/35 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute top-48 right-[2%] size-72 rounded-full bg-violet-100/70 blur-3xl" aria-hidden="true" />

      <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="mb-10 max-w-3xl lg:mb-14">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/80 px-3 py-1.5 text-sm font-semibold text-brand-700 shadow-xs backdrop-blur">
            <Zap className="size-4" />
            AI-powered, human-centered learning
          </div>
          <h1 className="text-display-md font-semibold tracking-tight text-gray-900 sm:text-display-lg lg:text-display-xl">
            Learn anything, <span className="text-brand-700">your way.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-gray-600 sm:text-xl">
            Tell Genie where you want to go. Edufinity shapes the questions, pace, and interactive course around you.
          </p>
        </div>

        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.75fr)] lg:gap-10">
          <ConversationPanel
            messages={conversation.messages}
            course={conversation.course}
            courseFile={conversation.courseFile}
            isSending={conversation.isSending}
            error={conversation.error}
            onSubmit={conversation.submitMessage}
            onSelectOption={conversation.selectOption}
            resolveCourseFileUrl={conversation.resolveCourseFileUrl}
          />

          <aside className="space-y-5 lg:sticky lg:top-26">
            <div className="rounded-2xl border border-gray-200 bg-white/90 p-5 shadow-sm backdrop-blur sm:p-6">
              <p className="text-sm font-semibold text-brand-700">How it works</p>
              <h2 className="mt-1 text-xl font-semibold text-gray-900">A course that starts with you</h2>
              <ol className="mt-6 space-y-5">
                {learningSteps.map((step, index) => (
                  <li key={step.title} className="flex gap-3.5">
                    <span className="relative flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
                      <step.icon className="size-5" />
                      <span className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-brand-600 text-[10px] font-bold text-white ring-2 ring-white">{index + 1}</span>
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-gray-900">{step.title}</h3>
                      <p className="mt-1 text-sm leading-5 text-gray-500">{step.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-gray-900 p-5 text-white shadow-md sm:p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-brand-200">
                <ShieldTick className="size-5" />
                Session ready
              </div>
              <h2 className="mt-3 text-lg font-semibold">Built for secure authentication</h2>
              <p className="mt-2 text-sm leading-6 text-gray-300">
                Tokens stay behind a dedicated session boundary, expire automatically, and never leak into UI components.
              </p>
              <div className="mt-4 flex items-center gap-2 text-xs font-medium text-gray-300">
                <CheckCircle className="size-4 text-green-400" />
                Ready for your identity provider
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
