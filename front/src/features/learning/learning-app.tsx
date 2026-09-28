import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Clock,
  SearchLg,
  Send01,
} from "@untitledui/icons";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { AiResponse, Course, CourseSummary, Discussion, DiscussionOption } from "@/api/schemas";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { services } from "@/app/services";
import { courseCompletionPercentage } from "@/features/learning/course-progress";
import { InteractiveActivity } from "@/features/learning/interactive-activity";
import { LessonExplainer } from "@/features/learning/lesson-explainer";

type View = "home" | "tutor" | "courses" | "course";
type ChatMessage = { role: "user" | "assistant"; content: string; options?: DiscussionOption[] };

const suggestions = [
  { label: "Understand a concept", prompt: "Help me understand how artificial intelligence works" },
  { label: "Build a practical skill", prompt: "Teach me the basics of personal finance" },
  { label: "Prepare for a subject", prompt: "Create a beginner-friendly path to learn biology" },
];

export function LearningApp() {
  const [view, setView] = useState<View>("home");
  const [recent, setRecent] = useState<Discussion[]>([]);
  const [recentLoading, setRecentLoading] = useState(true);
  const [discussionId, setDiscussionId] = useState<string>();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [course, setCourse] = useState<Course>();

  useEffect(() => {
    let active = true;
    void services.learning.listDiscussions()
      .then((result) => { if (active) setRecent(result.discussions); })
      .catch(() => { /* The dashboard remains useful while history is unavailable. */ })
      .finally(() => { if (active) setRecentLoading(false); });
    return () => { active = false; };
  }, []);

  const start = (id: string, prompt: string, response: AiResponse) => {
    setDiscussionId(id);
    setMessages([
      { role: "user", content: prompt },
      { role: "assistant", content: response.message, options: response.options },
    ]);
    setView("tutor");
  };

  const reset = () => {
    setDiscussionId(undefined);
    setMessages([]);
    setCourse(undefined);
    setView("home");
  };

  return (
    <DashboardShell
      area={view}
      onHome={() => setView("home")}
      onNew={reset}
      onTutor={discussionId ? () => setView("tutor") : undefined}
      onCourses={() => setView("courses")}
    >
      {view === "home" && <Dashboard recent={recent} recentLoading={recentLoading} onStarted={start} />}
      {view === "courses" && <CoursesLibrary onNew={reset} onCourse={(savedCourse) => { setCourse(savedCourse); setView("course"); }} />}
      {view === "tutor" && discussionId && (
        <TutorRoom
          discussionId={discussionId}
          messages={messages}
          setMessages={setMessages}
          onBack={() => setView("home")}
          onCourse={(nextCourse) => { setCourse(nextCourse); setView("course"); }}
        />
      )}
      {view === "course" && course && <CourseWorkspace key={course.id} course={course} setCourse={setCourse} onBack={() => setView("tutor")} />}
    </DashboardShell>
  );
}

function CoursesLibrary({ onNew, onCourse }: { onNew: () => void; onCourse: (course: Course) => void }) {
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [openingId, setOpeningId] = useState<string>();
  const [error, setError] = useState<string>();

  const load = () => {
    setLoading(true);
    setError(undefined);
    void services.learning.listCourses()
      .then((result) => setCourses(result.courses))
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Your courses could not be loaded."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    let active = true;
    void services.learning.listCourses()
      .then((result) => { if (active) setCourses(result.courses); })
      .catch((caught) => { if (active) setError(caught instanceof Error ? caught.message : "Your courses could not be loaded."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const openCourse = async (summary: CourseSummary) => {
    setOpeningId(summary.id);
    setError(undefined);
    try {
      const result = await services.learning.getCourse(summary.id);
      onCourse(result.course);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "This course could not be opened.");
    } finally {
      setOpeningId(undefined);
    }
  };

  const normalizedQuery = query.trim().toLowerCase();
  const visibleCourses = normalizedQuery ? courses.filter((item) => item.title.toLowerCase().includes(normalizedQuery)) : courses;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-7 sm:py-10 lg:px-10">
      <header className="flex flex-col gap-5 border-b border-gray-200 pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.12em] text-brand-700">Library</p>
          <h1 className="mt-2 text-[1.9rem] font-semibold tracking-[-0.03em] text-gray-900">My courses</h1>
          <p className="mt-2 text-sm text-gray-500">{loading ? "Loading your course library…" : `${courses.length} ${courses.length === 1 ? "course" : "courses"}`}</p>
        </div>
        <button type="button" onClick={onNew} className="self-start rounded-md bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-700 sm:self-auto">New learning path</button>
      </header>

      <div className="mt-6 flex max-w-sm items-center gap-2 border-b border-gray-300 pb-2 focus-within:border-brand-600">
        <SearchLg className="size-4 text-gray-400" aria-hidden="true" />
        <label htmlFor="course-search" className="sr-only">Search courses</label>
        <input id="course-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by course title" className="w-full bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-400" />
      </div>

      {error && <div role="alert" className="mt-5 flex items-center justify-between gap-4 border-l-2 border-red-500 bg-red-50 px-4 py-3 text-sm text-red-700"><span>{error}</span><button type="button" onClick={load} className="font-semibold underline underline-offset-2">Retry</button></div>}

      {loading ? (
        <div className="mt-7 divide-y divide-gray-200 border-y border-gray-200" aria-label="Loading courses">
          {[0, 1, 2].map((item) => <div key={item} className="grid animate-pulse gap-3 py-5 sm:grid-cols-[1fr_9rem_8rem]"><div className="h-4 w-2/5 bg-gray-100" /><div className="h-3 bg-gray-100" /><div className="h-3 bg-gray-100" /></div>)}
        </div>
      ) : visibleCourses.length > 0 ? (
        <div className="mt-7">
          <div className="hidden grid-cols-[minmax(0,1fr)_8rem_10rem_6rem] gap-5 border-b border-gray-300 pb-2 text-xs font-semibold text-gray-500 sm:grid">
            <span>Course</span><span>Level</span><span>Progress</span><span className="text-right">Updated</span>
          </div>
          <div className="divide-y divide-gray-200 border-b border-gray-200">
            {visibleCourses.map((item) => {
              const legacyCompleted = readCompletedActivities(item.id).size;
              const completedLessons = Math.min(
                item.progress.total_lessons,
                Math.max(item.progress.completed_lessons, legacyCompleted),
              );
              const percent = courseCompletionPercentage(completedLessons, item.progress.total_lessons);
              const updated = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(item.updated_at));
              return (
                <button key={item.id} type="button" onClick={() => void openCourse(item)} disabled={openingId === item.id} className="group grid w-full gap-3 py-5 text-left hover:bg-gray-50 disabled:opacity-60 sm:grid-cols-[minmax(0,1fr)_8rem_10rem_6rem] sm:items-center sm:gap-5 sm:px-2">
                  <span className="min-w-0"><strong className="block truncate text-sm font-semibold text-gray-900 group-hover:text-brand-700">{item.title}</strong><span className="mt-1 block text-xs text-gray-500">{completedLessons} of {item.progress.total_lessons} lessons complete · {item.estimated_minutes} min</span></span>
                  <span className="text-xs font-medium capitalize text-gray-600">{item.audience_level}</span>
                  <span className="flex items-center gap-3"><span className="h-1.5 flex-1 bg-gray-200"><span className="block h-full bg-brand-600" style={{ width: `${percent}%` }} /></span><span className="w-8 text-right text-xs tabular-nums text-gray-500">{percent}%</span></span>
                  <span className="text-xs tabular-nums text-gray-500 sm:text-right">{openingId === item.id ? "Opening…" : updated}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="mt-7 border-y border-gray-200 py-8">
          <p className="text-sm font-medium text-gray-900">{normalizedQuery ? "No courses match that search." : "You have not created a course yet."}</p>
          <p className="mt-1 text-sm text-gray-500">{normalizedQuery ? "Try a shorter title or clear the search." : "Start with a learning goal and Genie will build the first one with you."}</p>
          {!normalizedQuery && <button type="button" onClick={onNew} className="mt-4 text-sm font-semibold text-brand-700 underline decoration-brand-200 underline-offset-4">Create your first course</button>}
        </div>
      )}
    </div>
  );
}

function Dashboard({ recent, recentLoading, onStarted }: { recent: Discussion[]; recentLoading: boolean; onStarted: (id: string, prompt: string, response: AiResponse) => void }) {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();

  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    const message = prompt.trim();
    if (!message || loading) return;
    setLoading(true);
    setError(undefined);
    try {
      const result = await services.learning.startDiscussion(message);
      onStarted(result.discussion.id, message, result.ai_response);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "We couldn't start this learning path. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const chooseSuggestion = (value: string) => {
    setPrompt(value);
    window.setTimeout(() => document.getElementById("learning-prompt")?.focus(), 0);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-7 sm:py-10 lg:px-10">
      <header className="animate-rise grid gap-2 border-b border-gray-200 pb-7 md:grid-cols-[1fr_18rem] md:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.12em] text-brand-700">Learning workspace</p>
          <h1 className="mt-2 text-[1.9rem] font-semibold tracking-[-0.03em] text-gray-900">What do you want to understand?</h1>
        </div>
        <p className="text-sm leading-6 text-gray-500 md:pb-0.5">Describe a topic, question, or practical outcome. Your tutor will define the course with you.</p>
      </header>

      <form onSubmit={submit} aria-busy={loading} className="mt-7 max-w-3xl border border-gray-300 bg-white p-3 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100 sm:p-4">
        <label htmlFor="learning-prompt" className="mb-2 block text-xs font-semibold text-gray-600">Learning goal</label>
        <textarea
          id="learning-prompt"
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void submit(); }
          }}
          rows={3}
          maxLength={4000}
          placeholder="I want to understand the basics of..."
          className="w-full resize-none border-0 bg-transparent py-1 text-[15px] leading-7 text-gray-900 outline-none placeholder:text-gray-400"
        />
        <div className="flex items-end justify-between gap-3 border-t border-gray-200 pt-3">
          <p className="hidden text-xs text-gray-500 sm:block">Press Enter to start · Shift + Enter for a new line</p>
          <button type="submit" disabled={!prompt.trim() || loading} className="ml-auto inline-flex items-center gap-2 rounded-md bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-gray-300">
            {loading ? <><span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> Thinking</> : <>Start learning <ArrowRight className="size-4" /></>}
          </button>
        </div>
      </form>
      {error && <p role="alert" className="mt-3 border-l-2 border-red-500 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <section className="mt-8 max-w-3xl">
        <h2 className="text-xs font-semibold uppercase tracking-[.1em] text-gray-500">Examples</h2>
        <div className="mt-2 divide-y divide-gray-200 border-y border-gray-200">
          {suggestions.map(({ label, prompt: value }) => (
            <button key={label} type="button" onClick={() => chooseSuggestion(value)} className="group grid w-full gap-1 py-3 text-left sm:grid-cols-[10rem_1fr] sm:gap-4">
              <strong className="text-sm font-medium text-gray-900 group-hover:text-brand-700">{label}</strong>
              <span className="text-sm text-gray-500 group-hover:text-gray-700">{value}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <div className="flex items-end justify-between">
          <div><h2 className="text-base font-semibold text-gray-900">Recent topics</h2><p className="mt-1 text-sm text-gray-500">Previous conversations with your tutor.</p></div>
        </div>
        {recentLoading ? (
          <div className="mt-4 divide-y divide-gray-200 border-y border-gray-200" aria-label="Loading recent topics">
            {[0, 1, 2].map((item) => <div key={item} className="flex animate-pulse items-center gap-5 py-4"><div className="h-3 w-16 bg-gray-100" /><div className="h-3 w-2/5 bg-gray-100" /></div>)}
          </div>
        ) : recent.length > 0 ? (
          <div className="mt-4 divide-y divide-gray-200 border-y border-gray-200">
            {recent.map((item) => <RecentCard key={item.id} discussion={item} />)}
          </div>
        ) : (
          <div className="mt-4 border-y border-gray-200 py-5">
            <p className="text-sm font-medium text-gray-700">No previous topics yet.</p><p className="mt-1 text-sm text-gray-500">Your first tutor conversation will appear here.</p>
          </div>
        )}
      </section>
    </div>
  );
}

function RecentCard({ discussion }: { discussion: Discussion }) {
  const date = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(discussion.updatedAt));
  return (
    <article className="grid gap-1 py-4 sm:grid-cols-[6rem_1fr_9rem] sm:items-center sm:gap-5">
      <span className="text-xs font-medium tabular-nums text-gray-400">{date}</span>
      <h3 className="line-clamp-1 text-sm font-medium text-gray-900">{discussion.title || discussion.learningGoal || "Untitled learning topic"}</h3>
      <p className="text-xs text-gray-500 sm:text-right">Tutor conversation</p>
    </article>
  );
}

function TutorRoom({ discussionId, messages, setMessages, onBack, onCourse }: { discussionId: string; messages: ChatMessage[]; setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>; onBack: () => void; onCourse: (course: Course) => void }) {
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  const send = async (input: { message?: string; optionId?: string; display: string }) => {
    if (loading) return;
    const previousMessages = messages;
    setMessages([...previousMessages.map((message) => ({ ...message, options: undefined })), { role: "user", content: input.display }]);
    setValue("");
    setLoading(true);
    setError(undefined);
    try {
      const result = await services.learning.reply(discussionId, { message: input.message, optionId: input.optionId });
      setMessages((current) => [...current, { role: "assistant", content: result.ai_response.message, options: result.ai_response.options }]);
      if (result.course) onCourse(result.course);
    } catch (caught) {
      setMessages(previousMessages);
      if (input.message) setValue(input.message);
      setError(caught instanceof Error ? caught.message : "Genie couldn't reply. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col lg:h-screen">
      <header className="flex h-16 shrink-0 items-center gap-3 border-b border-gray-200 bg-white px-4 sm:px-7">
        <button type="button" onClick={onBack} aria-label="Back to dashboard" className="rounded-md p-2 text-gray-500 hover:bg-gray-100"><ArrowLeft className="size-5" /></button>
        <div className="h-7 border-l border-gray-200" />
        <div><h1 className="text-sm font-semibold text-gray-900">Course planning with Genie</h1><p className="text-xs text-gray-500">A short conversation to define your goal</p></div>
      </header>

      <div className="scrollbar-subtle flex-1 overflow-y-auto px-4 py-7 sm:px-7">
        <div className="mx-auto max-w-[46rem] space-y-7">
          <p className="border-b border-gray-200 pb-5 text-sm leading-6 text-gray-500">Answer naturally. When the goal is clear, Genie will ask how deeply you want to study it and prepare the course.</p>
          {messages.map((message, index) => (
            <ChatBubble key={`${message.role}-${index}`} message={message} onOption={(option) => void send({ optionId: option.id, display: option.label })} disabled={loading} />
          ))}
          {loading && <div role="status" aria-live="polite" className="flex items-center gap-3 text-sm text-gray-500"><span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-gray-300 border-t-brand-700" />Genie is thinking…</div>}
          {error && <div role="alert" className="border-l-2 border-red-500 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
          <div ref={endRef} />
        </div>
      </div>

      <div className="shrink-0 border-t border-gray-200 bg-white px-4 py-4 sm:px-7">
        <form onSubmit={(event) => { event.preventDefault(); if (value.trim()) void send({ message: value.trim(), display: value.trim() }); }} aria-busy={loading} className="mx-auto flex max-w-[46rem] items-end gap-2 border border-gray-300 bg-white p-2 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100">
          <textarea value={value} onChange={(event) => setValue(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); if (value.trim()) void send({ message: value.trim(), display: value.trim() }); } }} rows={1} maxLength={4000} placeholder="Type your answer…" aria-label="Message Genie" className="max-h-32 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-sm text-gray-900 outline-none [field-sizing:content] placeholder:text-gray-400" />
          <button type="submit" disabled={!value.trim() || loading} aria-label="Send message" className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-600 text-white hover:bg-brand-700 disabled:bg-gray-300"><Send01 className="size-4" /></button>
        </form>
        <p className="mx-auto mt-2 max-w-3xl text-center text-[11px] text-gray-400">Genie can make mistakes. Check important information.</p>
      </div>
    </div>
  );
}

function ChatBubble({ message, onOption, disabled }: { message: ChatMessage; onOption: (option: DiscussionOption) => void; disabled: boolean }) {
  if (message.role === "user") return <div className="ml-auto max-w-[82%] whitespace-pre-wrap break-words rounded-md bg-gray-100 px-4 py-3 text-sm leading-6 text-gray-900">{message.content}</div>;
  return (
    <div className="max-w-2xl border-l-2 border-brand-300 pl-4">
      <div className="min-w-0">
        <p className="mb-1.5 text-xs font-semibold text-brand-700">Genie</p>
        <div className="whitespace-pre-wrap break-words text-sm leading-6 text-gray-700">{cleanAssistantText(message.content)}</div>
        {!!message.options?.length && <div className="mt-4 flex flex-wrap gap-2">{message.options.map((option) => <button key={option.id} type="button" disabled={disabled} onClick={() => onOption(option)} className="rounded-md border border-gray-300 bg-white px-3 py-2 text-left text-sm font-medium text-gray-800 hover:border-brand-400 hover:text-brand-700 disabled:opacity-50">{option.label}</button>)}</div>}
      </div>
    </div>
  );
}

function cleanAssistantText(content: string) {
  return content
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*/g, "")
    .replace(/`([^`]+)`/g, "$1")
    .trim();
}

function CourseWorkspace({ course, setCourse, onBack }: { course: Course; setCourse: (course: Course) => void; onBack: () => void }) {
  const [selected, setSelected] = useState(Math.max(0, course.progress.generated_lessons - 1));
  const [completedLessonIds, setCompletedLessonIds] = useState<Set<string>>(() => completedLessonsForCourse(course));
  const [loading, setLoading] = useState(false);
  const [savingProgress, setSavingProgress] = useState(false);
  const [error, setError] = useState<string>();
  const migratedLegacyProgress = useRef(false);
  const plan = course.document.plan;
  const lesson = plan.lessons[selected] ?? plan.lessons[0];

  useEffect(() => {
    if (migratedLegacyProgress.current) return;
    migratedLegacyProgress.current = true;
    const serverCompleted = new Set(course.document.completedLessonIds);
    const legacyCompleted = [...readCompletedActivities(course.id)]
      .filter((lessonId) => completedLessonIds.has(lessonId) && !serverCompleted.has(lessonId));
    if (legacyCompleted.length === 0) return;

    void (async () => {
      try {
        let migratedCourse = course;
        for (const lessonId of legacyCompleted) {
          const result = await services.learning.completeLesson(course.id, lessonId);
          migratedCourse = result.course;
        }
        setCourse(migratedCourse);
        setCompletedLessonIds(new Set(migratedCourse.document.completedLessonIds));
        clearCompletedActivities(course.id);
      } catch {
        // Keep displaying legacy progress and retry migration next time the course opens.
      }
    })();
  }, [completedLessonIds, course, setCourse]);

  const markActivityComplete = useCallback(async (lessonId: string) => {
    if (completedLessonIds.has(lessonId) || savingProgress) return;
    const previous = completedLessonIds;
    setCompletedLessonIds(new Set(previous).add(lessonId));
    setSavingProgress(true);
    setError(undefined);
    try {
      const result = await services.learning.completeLesson(course.id, lessonId);
      setCourse(result.course);
      setCompletedLessonIds(new Set(result.course.document.completedLessonIds));
      clearCompletedActivities(course.id);
    } catch (caught) {
      setCompletedLessonIds(previous);
      setError(caught instanceof Error ? caught.message : "Your progress could not be saved.");
    } finally {
      setSavingProgress(false);
    }
  }, [completedLessonIds, course.id, savingProgress, setCourse]);

  if (!lesson) return null;
  const activity = course.document.activities.find((item) => item.lesson_id === lesson.id);
  const progress = courseCompletionPercentage(completedLessonIds.size, course.progress.total_lessons);
  const allLessonsCompleted = completedLessonIds.size >= course.progress.total_lessons;

  const nextLesson = async () => {
    if (!course.progress.next_lesson_available || loading) return;
    setLoading(true);
    setError(undefined);
    try {
      const result = await services.learning.nextLesson(course.id);
      setCourse(result.course);
      setSelected(Math.max(0, result.course.progress.generated_lessons - 1));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The next lesson couldn't be prepared.");
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen">
      <header className="border-b border-gray-200 bg-white px-4 py-3 sm:px-7 lg:px-10">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <button type="button" onClick={onBack} className="rounded-md p-2 text-gray-500 hover:bg-gray-100" aria-label="Back to tutor"><ArrowLeft className="size-5" /></button>
          <div className="min-w-0 flex-1"><p className="text-xs font-semibold text-brand-700">Your course</p><h1 className="truncate text-base font-semibold text-gray-900">{course.title}</h1></div>
          <span className="hidden text-xs font-medium capitalize text-gray-500 sm:block">{plan.audience_level} level</span>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-7 px-4 py-7 sm:px-7 lg:grid-cols-[15rem_minmax(0,1fr)] lg:px-10 lg:py-9">
        <aside className="self-start border-b border-gray-200 pb-6 lg:sticky lg:top-6 lg:border-b-0 lg:border-r lg:pr-6">
          <div><div className="flex items-center justify-between text-xs font-semibold text-gray-600"><span>Course progress</span><span className="tabular-nums">{progress}%</span></div><div className="mt-2 h-1.5 overflow-hidden bg-gray-200"><div className="h-full bg-brand-600 transition-all" style={{ width: `${progress}%` }} /></div></div>
          <nav className="mt-5 space-y-0.5" aria-label="Course lessons">
            {plan.lessons.map((item, index) => {
              const available = index < course.progress.generated_lessons;
              const completed = completedLessonIds.has(item.id);
              return <button key={item.id} type="button" disabled={!available} onClick={() => setSelected(index)} className={`flex w-full items-start gap-3 border-l-2 px-3 py-2.5 text-left ${selected === index ? "border-brand-600 bg-brand-50 text-brand-700" : available ? "border-transparent text-gray-600 hover:bg-gray-50" : "cursor-not-allowed border-transparent text-gray-300"}`}><span className="mt-0.5 w-4 shrink-0 text-xs font-semibold tabular-nums">{completed ? <CheckCircle className="size-4 text-green-700" aria-label="Activity complete" /> : String(index + 1).padStart(2, "0")}</span><span className="line-clamp-2 text-sm font-medium leading-5">{item.title}</span></button>;
            })}
          </nav>
        </aside>

        <article className="min-w-0 animate-rise">
          <div className="border border-gray-200 bg-white p-6 sm:p-9 lg:p-11">
            <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-gray-500"><span className="font-semibold uppercase tracking-[.1em] text-brand-700">Lesson {selected + 1}</span>{lesson.estimated_minutes && <span className="inline-flex items-center gap-1.5"><Clock className="size-4" /> {lesson.estimated_minutes} min</span>}</div>
            <h2 className="mt-4 text-[1.75rem] font-semibold tracking-[-0.025em] text-gray-900">{lesson.title}</h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-7 text-gray-600">{lesson.objective}</p>
            <div className="my-7 h-px bg-gray-200" />
            <LessonExplainer key={lesson.id} courseId={course.id} lessonId={lesson.id}>
              <p className="max-w-[45rem] whitespace-pre-line text-[15px] leading-8 text-gray-700">{lesson.explanation}</p>
              <section className="mt-8 border-y border-gray-200 bg-gray-50 px-1 py-5 sm:px-5"><h3 className="text-sm font-semibold text-gray-900">Key takeaways</h3><ul className="mt-4 space-y-3">{lesson.key_points.map((point) => <li key={point} className="flex gap-3 text-sm leading-6 text-gray-700"><CheckCircle className="mt-0.5 size-4 shrink-0 text-brand-600" />{point}</li>)}</ul></section>
              <section className="mt-6 border-l-2 border-brand-400 pl-5"><h3 className="text-sm font-semibold text-gray-900">A simple example</h3><p className="mt-2 text-sm leading-7 text-gray-600">{lesson.example}</p></section>
            </LessonExplainer>
            <InteractiveActivity key={lesson.id} courseId={course.id} activity={activity} goal={lesson.activity.learning_goal} instruction={lesson.activity.instruction} completed={completedLessonIds.has(lesson.id)} onComplete={() => void markActivityComplete(lesson.id)} />
            {error && <p role="alert" className="mt-5 border-l-2 border-red-500 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
            <div className="mt-8 flex justify-end">
              {course.progress.next_lesson_available ? <button type="button" onClick={() => void nextLesson()} disabled={loading || savingProgress || !completedLessonIds.has(lesson.id)} className="inline-flex items-center gap-2 rounded-md bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">{loading ? "Preparing lesson…" : completedLessonIds.has(lesson.id) ? "Generate next lesson" : "Complete the activity to continue"}<ArrowRight className="size-4" /></button> : allLessonsCompleted ? <span className="inline-flex items-center gap-2 border-l-2 border-green-600 bg-green-50 px-3 py-2 text-sm font-semibold text-green-700"><CheckCircle className="size-4" />Course complete</span> : <span className="border-l-2 border-brand-400 bg-brand-50 px-3 py-2 text-sm font-medium text-brand-800">{course.progress.total_lessons - completedLessonIds.size} {course.progress.total_lessons - completedLessonIds.size === 1 ? "lesson" : "lessons"} remaining</span>}
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}

function completedActivitiesKey(courseId: string) {
  return `edufinity:completed-activities:${courseId}`;
}

function readCompletedActivities(courseId: string) {
  try {
    const stored = JSON.parse(window.localStorage.getItem(completedActivitiesKey(courseId)) ?? "[]");
    return new Set<string>(Array.isArray(stored) ? stored.filter((value): value is string => typeof value === "string") : []);
  } catch {
    return new Set<string>();
  }
}

function clearCompletedActivities(courseId: string) {
  try {
    window.localStorage.removeItem(completedActivitiesKey(courseId));
  } catch {
    // Progress is already stored on the server; stale legacy data is harmless.
  }
}

function completedLessonsForCourse(course: Course) {
  const generatedLessonIds = new Set(course.document.activities.map(({ lesson_id }) => lesson_id));
  return new Set([
    ...course.document.completedLessonIds,
    ...readCompletedActivities(course.id),
  ].filter((lessonId) => generatedLessonIds.has(lessonId)));
}
