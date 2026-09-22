import { ArrowRight, CheckCircle } from "@untitledui/icons";
import { Link } from "react-router";
import { AppShell } from "@/components/layout/app-shell";

const principles = [
  ["01", "Describe the outcome", "Start with what you want to understand or be able to do—not a course catalogue."],
  ["02", "Set the right depth", "Genie asks only the questions needed to match your level, pace, and preferred way of learning."],
  ["03", "Learn by doing", "Each lesson pairs clear explanation with a short activity that checks real understanding."],
] as const;

export function LandingPage() {
  const actions = (
    <div className="flex items-center gap-1">
      <Link to="/sign-in" className="px-3 py-2 text-sm font-medium text-gray-600 hover:text-gray-900">Sign in</Link>
      <Link to="/sign-up" className="rounded-md bg-gray-900 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-700">Get started</Link>
    </div>
  );

  return (
    <AppShell headerActions={actions}>
      <section className="border-b border-gray-200 bg-white px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1.08fr_.92fr] lg:items-end lg:gap-20">
          <div className="animate-rise max-w-2xl">
            <p className="text-sm font-semibold text-brand-700">A personal learning workspace</p>
            <h1 className="mt-4 max-w-[15ch] text-[2.55rem] font-semibold leading-[1.08] tracking-[-0.04em] text-gray-900 sm:text-[3.6rem]">
              Learn a subject by building your own course.
            </h1>
            <p className="mt-6 max-w-[38rem] text-lg leading-8 text-gray-600">
              Tell Edufinity what you want to learn. Your tutor clarifies the goal, creates a structured path, and gives you practical exercises as you progress.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link to="/sign-up" className="inline-flex items-center gap-2 rounded-md bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
                Create a learning path <ArrowRight className="size-4" />
              </Link>
              <a href="#method" className="text-sm font-semibold text-gray-600 underline decoration-gray-300 underline-offset-4 hover:text-gray-900">How it works</a>
            </div>
          </div>

          <CourseOutline />
        </div>
      </section>

      <section id="method" className="px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-8 border-b border-gray-200 pb-9 md:grid-cols-[.7fr_1.3fr]">
            <p className="text-sm font-semibold text-brand-700">The method</p>
            <div>
              <h2 className="max-w-2xl text-2xl font-semibold tracking-[-0.025em] text-gray-900 sm:text-3xl">A shorter route from curiosity to useful knowledge.</h2>
              <p className="mt-3 max-w-2xl text-base leading-7 text-gray-600">No browsing through generic course libraries. The syllabus starts with your goal and changes as you learn.</p>
            </div>
          </div>
          <div className="divide-y divide-gray-200">
            {principles.map(([number, title, description]) => (
              <article key={number} className="grid gap-3 py-7 sm:grid-cols-[5rem_15rem_1fr] sm:items-baseline">
                <span className="text-xs font-semibold tabular-nums text-gray-400">{number}</span>
                <h3 className="text-base font-semibold text-gray-900">{title}</h3>
                <p className="max-w-xl text-sm leading-6 text-gray-600">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </AppShell>
  );
}

function CourseOutline() {
  const lessons = [
    ["Money foundations", "Complete"],
    ["Build a workable budget", "Current"],
    ["Saving without guesswork", "Next"],
    ["A first investment plan", "Next"],
  ];
  return (
    <aside className="border-l-2 border-gray-900 pl-6 sm:pl-8" aria-label="Example course outline">
      <div className="flex items-baseline justify-between gap-4 border-b border-gray-200 pb-4">
        <div><p className="text-xs font-semibold uppercase tracking-[.12em] text-gray-500">Example course</p><h2 className="mt-1.5 text-xl font-semibold text-gray-900">Personal finance fundamentals</h2></div>
        <span className="text-sm tabular-nums text-gray-500">36%</span>
      </div>
      <ol className="divide-y divide-gray-200">
        {lessons.map(([title, state], index) => (
          <li key={title} className="flex items-center gap-4 py-4">
            <span className={`text-xs font-semibold tabular-nums ${state === "Current" ? "text-brand-700" : "text-gray-400"}`}>{String(index + 1).padStart(2, "0")}</span>
            <span className={`flex-1 text-sm font-medium ${state === "Next" ? "text-gray-500" : "text-gray-900"}`}>{title}</span>
            {state === "Complete" ? <CheckCircle className="size-4 text-green-700" /> : <span className={`text-xs ${state === "Current" ? "font-semibold text-brand-700" : "text-gray-400"}`}>{state}</span>}
          </li>
        ))}
      </ol>
      <p className="mt-4 text-xs leading-5 text-gray-500">Each course includes explanations, examples, and interactive practice generated for the learner’s stated goal.</p>
    </aside>
  );
}
