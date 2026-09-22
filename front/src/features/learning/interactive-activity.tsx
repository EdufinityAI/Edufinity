import {
  ArrowDown,
  ArrowUp,
  CheckCircle,
  PlayCircle,
  RefreshCcw01,
  Trophy01,
  XCircle,
} from "@untitledui/icons";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import type { Course } from "@/api/schemas";

type Activity = Course["document"]["activities"][number];

const nodeSchema = z.object({ id: z.string(), text: z.string() });
const settingsSchema = z.object({ allowRetry: z.boolean().optional() }).passthrough();
const quizSchema = z.object({
  title: z.string(),
  subtitle: z.string().optional(),
  settings: settingsSchema,
  questions: z.array(z.union([
    z.object({ id: z.string(), type: z.enum(["single", "multiple", "boolean"]), prompt: z.string(), options: z.array(z.object({ id: z.string(), text: z.string(), correct: z.boolean() })), explanation: z.string() }),
    z.object({ id: z.string(), type: z.literal("text"), prompt: z.string(), accepted: z.array(z.string()), explanation: z.string() }),
  ])),
});
const puzzleSchema = z.object({ title: z.string(), instruction: z.string(), settings: settingsSchema, items: z.array(z.object({ id: z.string(), text: z.string(), position: z.number() })) });
const matchingSchema = z.object({ title: z.string(), instruction: z.string(), settings: settingsSchema, left: z.array(nodeSchema), right: z.array(nodeSchema), pairs: z.array(z.object({ left: z.string(), right: z.string() })) });
const categorySchema = z.object({ title: z.string(), instruction: z.string(), settings: settingsSchema, categories: z.array(nodeSchema), items: z.array(z.object({ id: z.string(), text: z.string(), category: z.string() })) });
const memorySchema = z.object({ title: z.string(), instruction: z.string(), settings: settingsSchema, pairs: z.array(z.object({ id: z.string(), a: z.string(), b: z.string() })) });

export function InteractiveActivity({ activity, goal, instruction, completed = false, onComplete }: { activity?: Activity; goal: string; instruction: string; completed?: boolean; onComplete?: () => void }) {
  const [open, setOpen] = useState(false);

  return (
    <section className="mt-9 overflow-hidden border-y border-brand-300 bg-brand-50">
      <div className="p-5">
        <div className="flex items-start gap-3">
          <span className={`mt-0.5 shrink-0 ${completed ? "text-green-700" : "text-brand-700"}`}>{completed ? <CheckCircle className="size-5" /> : <PlayCircle className="size-5" />}</span>
          <div className="min-w-0 flex-1">
            <p className={`text-xs font-semibold uppercase tracking-wide ${completed ? "text-green-700" : "text-brand-700"}`}>{completed ? "Practice complete" : "Interactive practice"}</p>
            <h3 className="mt-1 text-base font-semibold text-gray-900">{goal}</h3>
            <p className="mt-2 text-sm leading-6 text-gray-600">{instruction}</p>
            {activity ? (
              <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} className="mt-4 inline-flex items-center gap-2 rounded-md bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-700">
                {open ? "Close activity" : "Start activity"}
                <PlayCircle className="size-4" />
              </button>
            ) : <p className="mt-4 text-sm font-medium text-gray-500">This activity is still being prepared.</p>}
          </div>
        </div>
      </div>
      {open && activity && <div className="animate-rise border-t border-brand-200 bg-white p-5 sm:p-6"><ActivityPlayer activity={activity} onComplete={onComplete} /></div>}
    </section>
  );
}

function ActivityPlayer({ activity, onComplete }: { activity: Activity; onComplete?: () => void }) {
  if (activity.type === "quiz") return <Quiz config={activity.config} onComplete={onComplete} />;
  if (activity.type === "mini_puzzle") return <Puzzle config={activity.config} onComplete={onComplete} />;
  if (activity.type === "arrow_matching") return <Matching config={activity.config} onComplete={onComplete} />;
  if (activity.type === "category_sort") return <CategorySort config={activity.config} onComplete={onComplete} />;
  if (activity.type === "memory_match") return <MemoryMatch config={activity.config} onComplete={onComplete} />;
  return <InvalidActivity />;
}

function Quiz({ config, onComplete }: { config: unknown; onComplete?: () => void }) {
  const parsed = quizSchema.safeParse(config);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [checked, setChecked] = useState(false);
  if (!parsed.success) return <InvalidActivity />;
  const quiz = parsed.data;
  const complete = quiz.questions.every((question) => (answers[question.id]?.length ?? 0) > 0);
  const correct = quiz.questions.filter((question) => isQuizAnswerCorrect(question, answers[question.id] ?? [])).length;

  const select = (questionId: string, optionId: string, multiple: boolean) => {
    setAnswers((current) => {
      const selected = current[questionId] ?? [];
      return { ...current, [questionId]: multiple ? (selected.includes(optionId) ? selected.filter((id) => id !== optionId) : [...selected, optionId]) : [optionId] };
    });
  };

  const checkAnswers = () => {
    setChecked(true);
    if (correct / quiz.questions.length >= 0.7) onComplete?.();
  };

  if (checked) return <Result correct={correct} total={quiz.questions.length} onRetry={() => { setAnswers({}); setChecked(false); }} />;

  return (
    <div>
      <ActivityHeading title={quiz.title} subtitle={quiz.subtitle} />
      <div className="mt-6 space-y-6">
        {quiz.questions.map((question, index) => (
          <fieldset key={question.id} className="border-t border-gray-200 pt-4 first:border-t-0 first:pt-0">
            <legend className="px-1 text-sm font-semibold text-gray-900">{index + 1}. {question.prompt}</legend>
            {question.type === "text" ? (
              <input type="text" value={answers[question.id]?.[0] ?? ""} onChange={(event) => setAnswers((current) => ({ ...current, [question.id]: [event.target.value] }))} className="mt-3 w-full rounded-md border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-brand-400" placeholder="Type your answer" />
            ) : (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">{question.options.map((option) => {
                const selected = answers[question.id]?.includes(option.id) ?? false;
                return <button key={option.id} type="button" aria-pressed={selected} onClick={() => select(question.id, option.id, question.type === "multiple")} className={`rounded-md border px-3 py-2.5 text-left text-sm font-medium ${selected ? "border-brand-500 bg-brand-50 text-brand-800" : "border-gray-200 text-gray-700 hover:border-brand-300 hover:bg-gray-50"}`}>{option.text}</button>;
              })}</div>
            )}
          </fieldset>
        ))}
      </div>
      <ActivityFooter><button type="button" disabled={!complete} onClick={checkAnswers} className="rounded-md bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-gray-300">Check answers</button></ActivityFooter>
    </div>
  );
}

type QuizQuestion = z.infer<typeof quizSchema>["questions"][number];
function isQuizAnswerCorrect(question: QuizQuestion, answers: string[]) {
  if (question.type === "text") return question.accepted.some((answer) => answer.trim().toLowerCase() === (answers[0] ?? "").trim().toLowerCase());
  const expected = question.options.filter((option) => option.correct).map((option) => option.id).sort();
  return JSON.stringify([...answers].sort()) === JSON.stringify(expected);
}

function Puzzle({ config, onComplete }: { config: unknown; onComplete?: () => void }) {
  const parsed = puzzleSchema.safeParse(config);
  if (!parsed.success) return <InvalidActivity />;
  return <PuzzleGame config={parsed.data} onComplete={onComplete} />;
}

function PuzzleGame({ config, onComplete }: { config: z.infer<typeof puzzleSchema>; onComplete?: () => void }) {
  const initial = useMemo(() => [...config.items].sort((a, b) => b.position - a.position), [config.items]);
  const [items, setItems] = useState(initial);
  const [checked, setChecked] = useState(false);
  const correct = items.every((item, index) => item.position === index + 1);
  const move = (index: number, direction: -1 | 1) => setItems((current) => {
    const target = index + direction;
    if (target < 0 || target >= current.length) return current;
    const next = [...current];
    [next[index], next[target]] = [next[target]!, next[index]!];
    return next;
  });
  const checkOrder = () => { setChecked(true); if (correct) onComplete?.(); };
  return <div><ActivityHeading title={config.title} subtitle={config.instruction} /><ol className="mt-5 divide-y divide-gray-200 border-y border-gray-200">{items.map((item, index) => <li key={item.id} className="flex items-center gap-3 py-3"><span className="w-6 text-center text-xs font-semibold tabular-nums text-gray-500">{index + 1}</span><span className="flex-1 text-sm text-gray-700">{item.text}</span><button type="button" onClick={() => move(index, -1)} disabled={index === 0 || checked} aria-label={`Move ${item.text} up`} className="rounded-md p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-30"><ArrowUp className="size-4" /></button><button type="button" onClick={() => move(index, 1)} disabled={index === items.length - 1 || checked} aria-label={`Move ${item.text} down`} className="rounded-md p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-30"><ArrowDown className="size-4" /></button></li>)}</ol>{checked ? <InlineResult correct={correct} onRetry={() => { setItems(initial); setChecked(false); }} /> : <ActivityFooter><button type="button" onClick={checkOrder} className="rounded-md bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-700">Check order</button></ActivityFooter>}</div>;
}

function Matching({ config, onComplete }: { config: unknown; onComplete?: () => void }) {
  const parsed = matchingSchema.safeParse(config);
  if (!parsed.success) return <InvalidActivity />;
  return <SelectGame title={parsed.data.title} instruction={parsed.data.instruction} items={parsed.data.left} choices={parsed.data.right} expected={Object.fromEntries(parsed.data.pairs.map((pair) => [pair.left, pair.right]))} action="Check matches" onComplete={onComplete} />;
}

function CategorySort({ config, onComplete }: { config: unknown; onComplete?: () => void }) {
  const parsed = categorySchema.safeParse(config);
  if (!parsed.success) return <InvalidActivity />;
  return <SelectGame title={parsed.data.title} instruction={parsed.data.instruction} items={parsed.data.items} choices={parsed.data.categories} expected={Object.fromEntries(parsed.data.items.map((item) => [item.id, item.category]))} action="Check sort" onComplete={onComplete} />;
}

function SelectGame({ title, instruction, items, choices, expected, action, onComplete }: { title: string; instruction: string; items: { id: string; text: string }[]; choices: { id: string; text: string }[]; expected: Record<string, string>; action: string; onComplete?: () => void }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const correct = items.filter((item) => answers[item.id] === expected[item.id]).length;
  const checkAnswers = () => { setChecked(true); if (correct / items.length >= 0.7) onComplete?.(); };
  return <div><ActivityHeading title={title} subtitle={instruction} /><div className="mt-5 divide-y divide-gray-200 border-y border-gray-200">{items.map((item) => <label key={item.id} className="grid gap-2 py-3 text-sm font-medium text-gray-700 sm:grid-cols-[1fr_12rem] sm:items-center"><span>{item.text}</span><select value={answers[item.id] ?? ""} disabled={checked} onChange={(event) => setAnswers((current) => ({ ...current, [item.id]: event.target.value }))} className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-400"><option value="">Choose…</option>{choices.map((choice) => <option key={choice.id} value={choice.id}>{choice.text}</option>)}</select></label>)}</div>{checked ? <Result correct={correct} total={items.length} onRetry={() => { setAnswers({}); setChecked(false); }} /> : <ActivityFooter><button type="button" disabled={Object.keys(answers).length !== items.length} onClick={checkAnswers} className="rounded-md bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-gray-300">{action}</button></ActivityFooter>}</div>;
}

function MemoryMatch({ config, onComplete }: { config: unknown; onComplete?: () => void }) {
  const parsed = memorySchema.safeParse(config);
  if (!parsed.success) return <InvalidActivity />;
  return <MemoryGame config={parsed.data} onComplete={onComplete} />;
}

function MemoryGame({ config, onComplete }: { config: z.infer<typeof memorySchema>; onComplete?: () => void }) {
  const cards = useMemo(() => config.pairs.flatMap((pair) => [{ key: `${pair.id}-a`, pair: pair.id, text: pair.a }, { key: `${pair.id}-b`, pair: pair.id, text: pair.b }]).sort((a, b) => b.key.localeCompare(a.key)), [config.pairs]);
  const [revealed, setRevealed] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  useEffect(() => {
    if (revealed.length !== 2) return;
    const selected = cards.filter((card) => revealed.includes(card.key));
    const timer = window.setTimeout(() => {
      if (selected[0]?.pair === selected[1]?.pair) setMatched((current) => [...current, selected[0]!.pair]);
      setRevealed([]);
    }, selected[0]?.pair === selected[1]?.pair ? 350 : 750);
    return () => window.clearTimeout(timer);
  }, [cards, revealed]);
  const done = matched.length === config.pairs.length;
  useEffect(() => { if (done) onComplete?.(); }, [done, onComplete]);
  const reset = () => { setRevealed([]); setMatched([]); };
  return <div><ActivityHeading title={config.title} subtitle={config.instruction} /><div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">{cards.map((card) => { const visible = revealed.includes(card.key) || matched.includes(card.pair); return <button key={card.key} type="button" disabled={matched.includes(card.pair) || revealed.length === 2} onClick={() => setRevealed((current) => [...current, card.key])} className={`min-h-24 rounded-xl border p-3 text-sm font-semibold ${visible ? "border-brand-300 bg-brand-50 text-brand-800" : "border-gray-200 bg-gray-50 text-gray-400 hover:border-brand-300"}`}>{visible ? card.text : "?"}</button>; })}</div>{done && <Result correct={config.pairs.length} total={config.pairs.length} onRetry={reset} />}</div>;
}

function ActivityHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return <div><h4 className="text-lg font-semibold text-gray-900">{title}</h4>{subtitle && <p className="mt-1 text-sm leading-6 text-gray-500">{subtitle}</p>}</div>;
}

function ActivityFooter({ children }: { children: React.ReactNode }) { return <div className="mt-6 flex justify-end">{children}</div>; }

function Result({ correct, total, onRetry }: { correct: number; total: number; onRetry: () => void }) {
  const passed = correct / total >= 0.7;
  return <div className={`mt-6 border-l-2 p-5 ${passed ? "border-green-600 bg-green-50" : "border-amber-600 bg-amber-50"}`}><div className="flex items-start gap-3">{passed ? <Trophy01 className="size-6 shrink-0 text-green-700" /> : <XCircle className="size-6 shrink-0 text-amber-700" />}<div className="flex-1"><p className={`font-semibold ${passed ? "text-green-800" : "text-amber-800"}`}>{passed ? "Great work—activity complete!" : "Almost there—try once more."}</p><p className="mt-1 text-sm text-gray-600">You got {correct} of {total} correct.</p></div><button type="button" onClick={onRetry} className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"><RefreshCcw01 className="size-4" /> Retry</button></div></div>;
}

function InlineResult({ correct, onRetry }: { correct: boolean; onRetry: () => void }) { return correct ? <div className="mt-5 flex items-center gap-2 rounded-xl bg-green-50 p-4 text-sm font-semibold text-green-700"><CheckCircle className="size-5" />Perfect order—activity complete!</div> : <div className="mt-5 flex items-center justify-between gap-3 rounded-xl bg-amber-50 p-4 text-sm font-semibold text-amber-800"><span>That order is not quite right yet.</span><button type="button" onClick={onRetry} className="rounded-lg bg-white px-3 py-2 shadow-xs">Try again</button></div>; }

function InvalidActivity() { return <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">This activity could not be loaded. Generate the lesson again or try a new course.</p>; }
