"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Briefcase,
  CalendarDays,
  Dumbbell,
  Plus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { MobilePillarTab } from "./navigation";

interface MobileBottomNavProps {
  activeTab: MobilePillarTab;
  onSelectTab: (tab: MobilePillarTab) => void;
  onOpenQuickAdd: () => void;
}

const MOBILE_TABS: {
  id: MobilePillarTab;
  label: string;
  accentClass: string;
  icon: typeof CalendarDays;
}[] = [
  {
    id: "today",
    label: "Today",
    accentClass: "text-zinc-100",
    icon: CalendarDays,
  },
  {
    id: "work",
    label: "Work",
    accentClass: "text-[var(--pillar-work)]",
    icon: Briefcase,
  },
  {
    id: "study",
    label: "Study",
    accentClass: "text-[var(--pillar-study)]",
    icon: BookOpen,
  },
  {
    id: "fitness",
    label: "Fitness",
    accentClass: "text-[var(--pillar-fitness)]",
    icon: Dumbbell,
  },
];

export function MobileBottomNav({
  activeTab,
  onSelectTab,
  onOpenQuickAdd,
}: MobileBottomNavProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleTabPress = (tabId: MobilePillarTab) => {
    onSelectTab(tabId);
    if (pathname !== "/" && pathname !== "/dashboard") {
      router.push("/");
    }
  };

  return (
    <div className="lg:hidden">
      {/* Floating + Quick-Add button (44x44px+ touch target) */}
      <button
        type="button"
        onClick={onOpenQuickAdd}
        aria-label="Quick Add"
        className="fixed bottom-20 right-4 z-40 flex h-12 w-12 min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-zinc-700 bg-zinc-50 text-zinc-950 shadow-lg transition-transform active:scale-95"
      >
        <Plus className="h-5 w-5" />
      </button>

      {/* Sticky Bottom Navigation Bar with 4 tabs (44x44px min touch targets) */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#27272A] bg-[#09090B]/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1 py-1.5">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const isSelected =
              (pathname === "/" || pathname === "/dashboard") &&
              activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabPress(tab.id)}
                className={cn(
                  "flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium transition-colors",
                  isSelected
                    ? "bg-[#18181B] text-zinc-50"
                    : "text-zinc-500 hover:text-zinc-300"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4",
                    isSelected ? tab.accentClass : "text-zinc-500"
                  )}
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
