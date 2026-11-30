export const STUDY_CONFIDENCES = [
  "hard",
  "medium",
  "easy",
  "mastered",
] as const;
export type StudyConfidence = (typeof STUDY_CONFIDENCES)[number];

export const STUDY_ITEM_TYPES = ["concept", "problem", "resource"] as const;
export type StudyItemType = (typeof STUDY_ITEM_TYPES)[number];

export const STUDY_ITEM_STATUSES = ["backlog", "today", "done"] as const;
export type StudyItemStatus = (typeof STUDY_ITEM_STATUSES)[number];

const DATE_STR_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Checks whether a value is a valid YYYY-MM-DD local date string.
 */
export function isValidDateStr(value: unknown): value is string {
  return typeof value === "string" && DATE_STR_REGEX.test(value);
}

/**
 * Splits multi-line pasted text into clean study item titles, stripping
 * leading markdown bullets, checkboxes, and numbered list prefixes.
 */
export function parseBulkStudyLines(rawText: string): string[] {
  return rawText
    .split(/\r?\n/)
    .map((line) =>
      line
        .trim()
        .replace(
          /^(?:[-*•]\s*(?:\[\s*[xX ]?\s*\]\s*)?|\[\s*[xX ]?\s*\]\s*|\d+[.)]\s+)/,
          ""
        )
        .trim()
    )
    .filter((line) => line.length > 0)
    .map((line) => line.slice(0, 200));
}
