type DiscussionTurn = {
  role: "user" | "assistant";
};

export function hasReachedGenieQuestionLimit(
  history: DiscussionTurn[],
  maximumQuestions: number,
): boolean {
  const questionsAsked = history.filter(({ role }) => role === "assistant").length;
  return questionsAsked >= maximumQuestions;
}
