import { CheckCircle, PlayCircle } from "@untitledui/icons";
import { useEffect, useRef, useState } from "react";
import type { Course } from "@/api/schemas";
import { services } from "@/app/services";

type Activity = Course["document"]["activities"][number];

type ActivityResultMessage = {
  type: string;
  payload?: {
    completed?: boolean;
    score?: { passed?: boolean };
  };
};

export function InteractiveActivity({
  courseId,
  activity,
  goal,
  instruction,
  completed = false,
  onComplete,
}: {
  courseId?: string;
  activity?: Activity;
  goal: string;
  instruction: string;
  completed?: boolean;
  onComplete?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [document, setDocument] = useState<string>();
  const [error, setError] = useState<string>();
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!open || !activity || !courseId || document || error) return;
    let current = true;
    void services.learning.getActivityDocument(courseId, activity.lesson_id)
      .then((response) => {
        if (current) setDocument(response.document);
      })
      .catch(() => {
        if (current) setError("This activity could not be loaded. Please try again.");
      });
    return () => { current = false; };
  }, [activity, courseId, document, error, open]);

  useEffect(() => {
    if (!activity) return;
    const receiveResult = (event: MessageEvent<unknown>) => {
      if (event.source !== frameRef.current?.contentWindow || !isActivityResult(event.data)) return;
      if (event.data.type !== `${activity.type}:result`) return;
      if (event.data.payload?.completed && event.data.payload.score?.passed) onComplete?.();
    };
    window.addEventListener("message", receiveResult);
    return () => window.removeEventListener("message", receiveResult);
  }, [activity, onComplete]);

  const toggle = () => {
    if (!open) setError(undefined);
    setOpen((value) => !value);
  };

  return (
    <section className="mt-9 overflow-hidden border-y border-brand-300 bg-brand-50">
      <div className="p-5">
        <div className="flex items-start gap-3">
          <span className={`mt-0.5 shrink-0 ${completed ? "text-green-700" : "text-brand-700"}`}>{completed ? <CheckCircle className="size-5" /> : <PlayCircle className="size-5" />}</span>
          <div className="min-w-0 flex-1">
            <p className={`text-xs font-semibold uppercase tracking-wide ${completed ? "text-green-700" : "text-brand-700"}`}>{completed ? "Practice complete" : "Interactive practice"}</p>
            <h3 className="mt-1 text-base font-semibold text-gray-900">{goal}</h3>
            <p className="mt-2 text-sm leading-6 text-gray-600">{instruction}</p>
            {activity && courseId ? (
              <button type="button" onClick={toggle} aria-expanded={open} className="mt-4 inline-flex items-center gap-2 rounded-md bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-700">
                {open ? "Close activity" : "Start activity"}
                <PlayCircle className="size-4" />
              </button>
            ) : <p className="mt-4 text-sm font-medium text-gray-500">This activity is still being prepared.</p>}
          </div>
        </div>
      </div>
      {open && (
        <div className="animate-rise border-t border-brand-200 bg-white p-3 sm:p-5">
          {!document && !error && <p role="status" className="p-5 text-sm text-gray-500">Loading activity…</p>}
          {error && <p role="alert" className="rounded-md bg-amber-50 p-4 text-sm text-amber-800">{error}</p>}
          {document && activity && (
            <iframe
              ref={frameRef}
              title={`${activity.type.replaceAll("_", " ")} activity`}
              sandbox="allow-scripts"
              srcDoc={document}
              className="h-[42rem] w-full border-0"
            />
          )}
        </div>
      )}
    </section>
  );
}

function isActivityResult(value: unknown): value is ActivityResultMessage {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.type === "string" && candidate.type.endsWith(":result");
}
