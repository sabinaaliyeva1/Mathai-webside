export const MIXED_TEST_QUESTION_COUNT = 25;
export const SUBTOPIC_TEST_DEFAULT_QUESTION_COUNT = 10;
export const SUBTOPIC_TEST_MAX_QUESTION_COUNT = 25;

export function getFreeDailyTestLimit(): number {
  const value = Number(process.env.FREE_DAILY_TEST_LIMIT ?? "3");
  return Number.isFinite(value) && value > 0 ? value : 3;
}
