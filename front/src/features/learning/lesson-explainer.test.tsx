import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LessonExplainer } from "@/features/learning/lesson-explainer";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("LessonExplainer", () => {
  it("explains text selected from the lesson", async () => {
    render(
      <LessonExplainer courseId="course-1" lessonId="lesson-1">
        <p data-testid="passage">Energy moves between trophic levels.</p>
      </LessonExplainer>,
    );

    const passage = screen.getByTestId("passage");
    vi.spyOn(window, "getSelection").mockReturnValue({
      isCollapsed: false,
      anchorNode: passage.firstChild,
      focusNode: passage.firstChild,
      toString: () => "Energy moves between trophic levels.",
      removeAllRanges: vi.fn(),
      rangeCount: 1,
      getRangeAt: () => ({
        getClientRects: () => ({ length: 1, item: () => ({ right: 900, top: 300, bottom: 320 }) }),
        getBoundingClientRect: () => ({ right: 900, top: 300, bottom: 320 }),
      }),
    } as unknown as Selection);

    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({
      explication: {
        selected_text: "Energy moves between trophic levels.",
        explanation: "Only part of the energy passes from one level to the next.",
        analogy: "It is like passing water between leaky buckets.",
        check_question: "Why is less energy available at higher levels?",
      },
    }), { status: 200, headers: { "Content-Type": "application/json" } }));

    fireEvent.mouseUp(passage);
    const contextualAction = screen.getByRole("button", { name: "Explain selected passage" });
    expect(contextualAction).toBeVisible();
    expect(contextualAction).toHaveStyle({ left: "862px", top: "328px" });
    fireEvent.click(contextualAction);

    await waitFor(() => expect(screen.getByText(/Only part of the energy/)).toBeInTheDocument());
    expect(screen.getByText(/leaky buckets/)).toBeInTheDocument();
    expect(screen.getByText(/Why is less energy/)).toBeInTheDocument();
  });
});
