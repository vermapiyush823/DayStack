import type { ContextMode } from "@/models/User";

export interface NavItem {
  label: string;
  href: string;
  icon: "today" | "study" | "gym" | "review" | "settings";
  badge?: string;
}

export const DESKTOP_NAV_ITEMS: NavItem[] = [
  { label: "Today", href: "/", icon: "today" },
  { label: "Study Queue", href: "/study", icon: "study" },
  { label: "Fitness", href: "/fitness", icon: "gym" },
  { label: "Weekly Review", href: "/review", icon: "review" },
  { label: "Settings", href: "/settings", icon: "settings" },
];

export const CONTEXT_MODE_OPTIONS: {
  value: ContextMode;
  label: string;
  hint: string;
  dotClass: string;
}[] = [
  {
    value: "normal",
    label: "Normal",
    hint: "Balanced Work, Study & Fitness targets",
    dotClass: "bg-emerald-400",
  },
  {
    value: "crunch",
    label: "Crunch",
    hint: "Deep Work priority, maintenance fitness",
    dotClass: "bg-indigo-400",
  },
  {
    value: "travel",
    label: "Travel",
    hint: "Portable habits & minimal equipment",
    dotClass: "bg-amber-400",
  },
  {
    value: "rest",
    label: "Rest Day",
    hint: "Recovery, light review & hydration",
    dotClass: "bg-zinc-400",
  },
];

export type MobilePillarTab = "today" | "work" | "study" | "fitness";
