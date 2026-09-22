export function courseCompletionPercentage(completedLessons: number, totalLessons: number) {
  if (!Number.isFinite(totalLessons) || totalLessons <= 0) return 0;
  const completed = Number.isFinite(completedLessons) ? completedLessons : 0;
  return Math.round((Math.min(totalLessons, Math.max(0, completed)) / totalLessons) * 100);
}
