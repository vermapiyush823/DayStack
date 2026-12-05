export type AppTabId = "today" | "prep" | "gym" | "work";

export interface AppTabItem {
  id: AppTabId;
  label: string;
  href: string;
  accentText: string;
  accentBg: string;
  accentBorder: string;
  dotColor: string;
}

export const APP_TABS: AppTabItem[] = [
  {
    id: "today",
    label: "Today",
    href: "/",
    accentText: "text-zinc-50",
    accentBg: "bg-zinc-800/70",
    accentBorder: "border-zinc-700",
    dotColor: "bg-zinc-100",
  },
  {
    id: "prep",
    label: "Prep",
    href: "/prep",
    accentText: "text-emerald-400",
    accentBg: "bg-emerald-500/15",
    accentBorder: "border-emerald-500/40",
    dotColor: "bg-emerald-400",
  },
  {
    id: "gym",
    label: "Gym",
    href: "/gym",
    accentText: "text-amber-400",
    accentBg: "bg-amber-500/15",
    accentBorder: "border-amber-500/40",
    dotColor: "bg-amber-400",
  },
  {
    id: "work",
    label: "Work",
    href: "/work",
    accentText: "text-indigo-400",
    accentBg: "bg-indigo-500/15",
    accentBorder: "border-indigo-500/40",
    dotColor: "bg-indigo-400",
  },
];

export function resolveTabFromPathname(pathname: string): AppTabId {
  if (pathname.startsWith("/prep") || pathname.startsWith("/study")) {
    return "prep";
  }
  if (pathname.startsWith("/gym") || pathname.startsWith("/fitness")) {
    return "gym";
  }
  if (pathname.startsWith("/work")) {
    return "work";
  }
  return "today";
}
