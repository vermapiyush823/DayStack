export const WORK_TASK_BUCKETS = ["today", "upcoming", "idea"] as const;
export type WorkTaskBucket = (typeof WORK_TASK_BUCKETS)[number];
