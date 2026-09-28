import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { InteractiveActivity } from "@/features/learning/interactive-activity";

const { getActivityDocument } = vi.hoisted(() => ({ getActivityDocument: vi.fn() }));

vi.mock("@/app/services", () => ({
  services: { learning: { getActivityDocument } },
}));

describe("InteractiveActivity", () => {
  beforeEach(() => {
    getActivityDocument.mockReset();
    getActivityDocument.mockResolvedValue({ document: "<!doctype html><p>Existing quiz engine</p>" });
  });

  it("loads the existing mini-game document and records its passing result", async () => {
    const onComplete = vi.fn();
    render(
      <InteractiveActivity
        courseId="course-1"
        goal="Check the basics"
        instruction="Answer two questions."
        onComplete={onComplete}
        activity={{ lesson_id: "lesson-1", type: "quiz", config: {} }}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /start activity/i }));
    const frame = await screen.findByTitle("quiz activity") as HTMLIFrameElement;

    expect(getActivityDocument).toHaveBeenCalledWith("course-1", "lesson-1");
    expect(frame.srcdoc).toContain("Existing quiz engine");

    window.dispatchEvent(new MessageEvent("message", {
      source: frame.contentWindow,
      data: { type: "quiz:result", payload: { completed: true, score: { passed: true } } },
    }));

    await waitFor(() => expect(onComplete).toHaveBeenCalledOnce());
  });

  it("ignores results from another source or game type", async () => {
    const onComplete = vi.fn();
    render(
      <InteractiveActivity
        courseId="course-1"
        goal="Check the basics"
        instruction="Answer the questions."
        onComplete={onComplete}
        activity={{ lesson_id: "lesson-1", type: "quiz", config: {} }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /start activity/i }));
    const frame = await screen.findByTitle("quiz activity") as HTMLIFrameElement;

    window.dispatchEvent(new MessageEvent("message", {
      source: frame.contentWindow,
      data: { type: "memory_match:result", payload: { completed: true, score: { passed: true } } },
    }));
    window.dispatchEvent(new MessageEvent("message", {
      data: { type: "quiz:result", payload: { completed: true, score: { passed: true } } },
    }));

    expect(onComplete).not.toHaveBeenCalled();
  });

  it("shows the completed state with a green check", () => {
    render(<InteractiveActivity goal="Check the basics" instruction="Answer the questions." completed />);

    expect(screen.getByText("Practice complete")).toHaveClass("text-green-700");
  });
});
