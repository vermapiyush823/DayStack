"use client";

import { useMemo, useState } from "react";
import { format, parseISO, subDays } from "date-fns";
import { CheckCircle2, Dumbbell, Moon, Scale, Utensils } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FitnessHeatmapMap } from "@/hooks/useDailyLog";
import type { FitnessHeatmapDay, WorkoutFeel } from "@/lib/fitness-utils";
import { BottomSheet } from "@/components/ui/bottom-sheet";

interface GymHeatmapProps {
  heatmap: FitnessHeatmapMap;
}

const HEATMAP_DAYS = 84;

const LEVEL_LABELS: Record<0 | 1 | 2 | 3, string> = {
  0: "No activity",
  1: "Light Check-in",
  2: "Solid Day",
  3: "Strong Day",
};

const FEEL_LABELS: Record<WorkoutFeel, string> = {
  strong: "Strong",
  normal: "Normal",
  low: "Low",
};

function getCellStyle(level: 0 | 1 | 2 | 3): string {
  if (level === 0) return "bg-[#09090B] border border-[#27272A]";
  if (level === 1) return "bg-amber-950 border border-amber-800";
  if (level === 2) return "bg-amber-600 border border-amber-500/70";
  return "bg-amber-400 border border-amber-300/70";
}

export function GymHeatmap({ heatmap }: GymHeatmapProps) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const cells = useMemo(() => {
    const today = new Date();
    const list: { date: string; data: FitnessHeatmapDay }[] = [];
    for (let i = HEATMAP_DAYS - 1; i >= 0; i--) {
      const dateStr = format(subDays(today, i), "yyyy-MM-dd");
      list.push({
        date: dateStr,
        data: heatmap[dateStr] ?? {
          level: 0,
          isRestDay: false,
          workoutSplit: null,
          workoutCompleted: false,
          workoutFeel: null,
          essentialsDone: 0,
          essentialsTotal: 5,
          mealsCount: 0,
          mealNames: [],
          bodyWeightKg: null,
        },
      });
    }
    return list;
  }, [heatmap]);

  const weeks = useMemo(() => {
    const grouped: { date: string; data: FitnessHeatmapDay }[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      grouped.push(cells.slice(i, i + 7));
    }
    return grouped;
  }, [cells]);

  const activeDaysCount = useMemo(
    () => cells.filter((cell) => cell.data.level > 0).length,
    [cells]
  );

  const workoutsCount = useMemo(
    () => cells.filter((cell) => cell.data.workoutCompleted).length,
    [cells]
  );

  const selectedData = selectedDate ? heatmap[selectedDate] ?? null : null;

  return (
    <>
      <section className="space-y-3 rounded-2xl border border-[#27272A] bg-[#18181B] p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              12-Week Fitness Consistency
            </h2>
            <p className="text-xs text-zinc-500">Tap any square for details</p>
          </div>
          <span className="font-mono text-xs text-amber-400">
            {activeDaysCount}d active · {workoutsCount} lifts
          </span>
        </div>

        <div className="grid grid-cols-12 gap-1">
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="grid grid-rows-7 gap-1">
              {week.map((cell) => (
                <button
                  key={cell.date}
                  type="button"
                  aria-label={`${cell.date} — ${LEVEL_LABELS[cell.data.level]}`}
                  onClick={() => setSelectedDate(cell.date)}
                  className={cn(
                    "aspect-square w-full rounded-[3px] transition-transform duration-100 active:scale-[0.85]",
                    getCellStyle(cell.data.level),
                    selectedDate === cell.date && "ring-1 ring-amber-400"
                  )}
                />
              ))}
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end gap-1.5 font-mono text-[10px] text-zinc-500">
          <span>Less</span>
          <span className="h-2.5 w-2.5 rounded-[2px] border border-[#27272A] bg-[#09090B]" />
          <span className="h-2.5 w-2.5 rounded-[2px] border border-amber-800 bg-amber-950" />
          <span className="h-2.5 w-2.5 rounded-[2px] bg-amber-600" />
          <span className="h-2.5 w-2.5 rounded-[2px] bg-amber-400" />
          <span>More</span>
        </div>
      </section>

      <BottomSheet
        open={Boolean(selectedDate)}
        onOpenChange={(open) => {
          if (!open) setSelectedDate(null);
        }}
        title={
          selectedDate
            ? format(parseISO(selectedDate), "EEE, MMM d, yyyy")
            : ""
        }
        description={
          selectedData ? LEVEL_LABELS[selectedData.level] : undefined
        }
      >
        {selectedData && (
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-3">
              <span className="flex items-center gap-2 text-zinc-400">
                {selectedData.isRestDay ? (
                  <Moon className="h-4 w-4 text-amber-400" />
                ) : (
                  <Dumbbell className="h-4 w-4 text-amber-400" />
                )}
                Split
              </span>
              <span className="font-mono text-zinc-100">
                {selectedData.isRestDay
                  ? "Rest Day"
                  : selectedData.workoutSplit
                    ? `${selectedData.workoutSplit}${selectedData.workoutFeel ? ` · ${FEEL_LABELS[selectedData.workoutFeel]}` : ""}`
                    : selectedData.workoutCompleted
                      ? "Workout Logged"
                      : "—"}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-3">
              <span className="flex items-center gap-2 text-zinc-400">
                <CheckCircle2 className="h-4 w-4 text-amber-400" />
                Essentials
              </span>
              <span className="font-mono text-zinc-100">
                {selectedData.essentialsDone} / {selectedData.essentialsTotal}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-3">
              <span className="flex items-center gap-2 text-zinc-400">
                <Utensils className="h-4 w-4 text-amber-400" />
                Meals
              </span>
              <span className="font-mono text-zinc-100">
                {selectedData.mealsCount > 0
                  ? selectedData.mealNames.slice(0, 3).join(", ") +
                    (selectedData.mealsCount > 3
                      ? ` +${selectedData.mealsCount - 3}`
                      : "")
                  : "0 logged"}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-3">
              <span className="flex items-center gap-2 text-zinc-400">
                <Scale className="h-4 w-4 text-amber-400" />
                Weight
              </span>
              <span className="font-mono text-zinc-100">
                {selectedData.bodyWeightKg !== null
                  ? `${selectedData.bodyWeightKg} kg`
                  : "—"}
              </span>
            </div>
          </div>
        )}
      </BottomSheet>
    </>
  );
}
