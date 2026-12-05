export const STUDY_ITEM_TYPES = ["concept", "problem", "resource"] as const;
export type StudyItemType = (typeof STUDY_ITEM_TYPES)[number];

export const DEFAULT_STUDY_TRACKS = [
  { name: "DSA", color: "#10B981", order: 0 },
  { name: "System Design", color: "#34D399", order: 1 },
  { name: "Backend / TS", color: "#6366F1", order: 2 },
  { name: "AI / Side Builds", color: "#F59E0B", order: 3 },
] as const;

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
