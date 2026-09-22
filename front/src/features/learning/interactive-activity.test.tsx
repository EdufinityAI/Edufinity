import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { InteractiveActivity } from "@/features/learning/interactive-activity";

describe("InteractiveActivity", () => {
  it("opens a generated quiz, accepts answers, and scores the result", () => {
    const onComplete = vi.fn();
    render(
      <InteractiveActivity
        goal="Check the basics"
        instruction="Answer two questions."
        onComplete={onComplete}
        activity={{
          lesson_id: "lesson-1",
          type: "quiz",
          config: {
            title: "Quick check",
            settings: { allowRetry: true },
            questions: [
              {
                id: "q1",
                type: "single",
                prompt: "What is the capital of France?",
                options: [
                  { id: "paris", text: "Paris", correct: true },
                  { id: "rome", text: "Rome", correct: false },
                ],
                explanation: "Paris is the capital of France.",
              },
              {
                id: "q2",
                type: "text",
                prompt: "How many sides does a triangle have?",
                accepted: ["3", "three"],
                explanation: "A triangle has three sides.",
              },
            ],
          },
        }}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /start activity/i }));
    fireEvent.click(screen.getByRole("button", { name: "Paris" }));
    fireEvent.change(screen.getByPlaceholderText("Type your answer"), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: /check answers/i }));

    expect(screen.getByText(/activity complete/i)).toBeInTheDocument();
    expect(screen.getByText(/2 of 2 correct/i)).toBeInTheDocument();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("shows the completed state with a green check", () => {
    render(<InteractiveActivity goal="Check the basics" instruction="Answer the questions." completed />);

    expect(screen.getByText("Practice complete")).toHaveClass("text-green-700");
  });
});
