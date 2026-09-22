import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Explication } from "@/api/schemas";
import { services } from "@/app/services";

const MAX_SELECTION_LENGTH = 1_000;

export function LessonExplainer({
  courseId,
  lessonId,
  children,
}: {
  courseId: string;
  lessonId: string;
  children: ReactNode;
}) {
  const contentRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const [selectedText, setSelectedText] = useState("");
  const [actionPosition, setActionPosition] = useState<{ x: number; y: number }>();
  const [result, setResult] = useState<Explication>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView?.({ behavior: "smooth", block: "center" });
  }, [result]);

  const rememberSelection = () => {
    const selection = window.getSelection();
    const content = contentRef.current;
    if (!selection || !content) return;
    if (selection.isCollapsed) {
      if (!loading && !result) {
        setSelectedText("");
        setActionPosition(undefined);
      }
      return;
    }

    const anchor = selection.anchorNode;
    const focus = selection.focusNode;
    if (!anchor || !focus || !content.contains(anchor) || !content.contains(focus)) return;

    const text = selection.toString().replace(/\s+/g, " ").trim();
    if (!text) return;
    setResult(undefined);
    setError(text.length > MAX_SELECTION_LENGTH
      ? "Select a shorter passage (up to 1,000 characters)."
      : undefined);
    setSelectedText(text);
    const range = selection.rangeCount > 0 ? selection.getRangeAt(0) : undefined;
    const rects = range?.getClientRects();
    const selectedRect = rects?.length ? rects.item(rects.length - 1) : range?.getBoundingClientRect();
    const contentRect = content.getBoundingClientRect();
    const anchorX = selectedRect?.right || contentRect.right || window.innerWidth / 2;
    const anchorBottom = selectedRect?.bottom || contentRect.top || 80;
    const anchorTop = selectedRect?.top || anchorBottom;
    const roomBelow = anchorBottom < window.innerHeight - 64;
    setActionPosition({
      x: Math.min(Math.max(anchorX - 38, 82), window.innerWidth - 82),
      y: roomBelow ? anchorBottom + 8 : anchorTop - 48,
    });
  };

  const explain = async () => {
    if (!selectedText || selectedText.length > MAX_SELECTION_LENGTH || loading) return;
    setLoading(true);
    setError(undefined);
    try {
      const response = await services.learning.explicate(courseId, selectedText, lessonId);
      setResult(response.explication);
      setActionPosition(undefined);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "This passage could not be explained. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section aria-label="Lesson reading and explainer">
      <div
        ref={contentRef}
        onMouseUp={rememberSelection}
        onKeyUp={() => rememberSelection()}
      >
        {children}
      </div>

      {selectedText && !result && actionPosition && createPortal(
        <button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => void explain()}
          disabled={selectedText.length > MAX_SELECTION_LENGTH || loading}
          aria-label="Explain selected passage"
          className="fixed z-[100] -translate-x-1/2 rounded-md bg-gray-900 px-3 py-2 text-sm font-semibold text-white shadow-lg hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-gray-500"
          style={{ left: actionPosition.x, top: actionPosition.y }}
        >
          {loading ? "Explaining…" : "Explain"}
        </button>,
        document.body,
      )}

      <div className="mt-7 border-y border-gray-200 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-gray-900">Need a clearer explanation?</h3>
            <p className="mt-1 text-xs leading-5 text-gray-500">Highlight a sentence or passage above, then ask the explainer.</p>
          </div>
          <button
            type="button"
            onClick={() => void explain()}
            disabled={!selectedText || selectedText.length > MAX_SELECTION_LENGTH || loading}
            className="self-start rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-700 hover:border-brand-400 hover:text-brand-700 disabled:cursor-not-allowed disabled:border-gray-200 disabled:text-gray-400 sm:self-auto"
          >
            {loading ? "Explaining…" : "Explain selection"}
          </button>
        </div>

        {selectedText && !result && (
          <blockquote className="mt-3 border-l-2 border-brand-300 pl-3 text-xs leading-5 text-gray-600">
            <span className="font-semibold text-gray-700">Selected: </span>
            {selectedText.length > 180 ? `${selectedText.slice(0, 180)}…` : selectedText}
          </blockquote>
        )}

        {error && <p role="alert" className="mt-3 border-l-2 border-red-500 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        {result && (
          <div ref={resultRef} className="mt-5 border-l-2 border-brand-600 pl-4" aria-live="polite">
            <p className="text-xs font-semibold uppercase tracking-[.1em] text-brand-700">Clearer explanation</p>
            <p className="mt-2 max-w-[45rem] text-sm leading-7 text-gray-700">{result.explanation}</p>
            {result.analogy && (
              <p className="mt-3 max-w-[45rem] text-sm leading-6 text-gray-600">
                <span className="font-semibold text-gray-800">Think of it this way: </span>{result.analogy}
              </p>
            )}
            {result.check_question && (
              <div className="mt-4 bg-gray-50 px-4 py-3">
                <p className="text-xs font-semibold text-gray-500">Check your understanding</p>
                <p className="mt-1 text-sm leading-6 text-gray-800">{result.check_question}</p>
              </div>
            )}
            <button
              type="button"
              onClick={() => { setSelectedText(""); setActionPosition(undefined); setResult(undefined); setError(undefined); window.getSelection()?.removeAllRanges(); }}
              className="mt-3 text-xs font-semibold text-gray-500 underline decoration-gray-300 underline-offset-4 hover:text-brand-700"
            >
              Clear explanation
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
