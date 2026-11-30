"use client";

import { useMemo, useRef, useState } from "react";
import { format, parseISO, subDays } from "date-fns";
import { CheckCircle2, Dumbbell, Moon, Scale, Utensils, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FitnessHeatmapMap } from "@/hooks/useDailyLog";
import type { FitnessHeatmapDay, FuelCheck, WorkoutFeel } from "@/lib/fitness-utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface FitnessHeatmapProps {
  heatmap: FitnessHeatmapMap;
  title?: string;
  description?: string;
}

const HEATMAP_DAYS = 84;

const LEVEL_LABELS: Record<0 | 1 | 2 | 3, string> = {
  0: "No activity",
  1: "Light Check-in",
  2: "Solid Day",
  3: "Strong Day",
};

const FUEL_LABELS: Record<FuelCheck, string> = {
  under: "Under",
  on_track: "On Track",
  surplus: "Surplus",
};

const FEEL_LABELS: Record<WorkoutFeel, string> = {
  strong: "Strong",
  normal: "Normal",
  low: "Low",
};

function getHeatmapCellStyle(level: 0 | 1 | 2 | 3): string {
  if (level === 0) return "bg-[#18181B] border border-[#27272A]";
  if (level === 1) return "bg-amber-950 border border-amber-800";
  if (level === 2) return "bg-amber-600 border border-amber-500/70";
  return "bg-amber-400 border border-amber-300/70";
}

export function FitnessHeatmap({
  heatmap,
  title = "12-Week Fitness Consistency",
  description = "Workouts, habits, fuel & recovery check-ins (last 84 days)",
}: FitnessHeatmapProps) {
  const [pinnedDate, setPinnedDate] = useState<string | null>(null);
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);
  const closeTimeoutRef = useRef<number | null>(null);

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
          workoutFeel: null,
          habitsDone: 0,
          habitsTotal: 4,
          mealsCount: 0,
          fuelCheck: null,
          energyRating: null,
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
    () => cells.filter((cell) => Boolean(cell.data.workoutSplit)).length,
    [cells]
  );

  const handleMouseEnter = (dateStr: string) => {
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setHoveredDate(dateStr);
  };

  const handleMouseLeave = (dateStr: string) => {
    closeTimeoutRef.current = window.setTimeout(() => {
      setHoveredDate((prev) => (prev === dateStr ? null : prev));
    }, 100);
  };

  return (
    <Card className="border border-[#27272A] bg-[#18181B] ring-0">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm font-medium text-zinc-100">
            {title}
          </CardTitle>
          <span className="font-mono text-[11px] text-zinc-400">
            {activeDaysCount}d active · {workoutsCount} lifts
          </span>
        </div>
        <CardDescription className="text-xs text-zinc-400">
          {description}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-2.5">
        <div className="grid grid-cols-12 gap-1">
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="grid grid-rows-7 gap-1">
              {week.map((cell) => {
                const isOpen =
                  pinnedDate === cell.date || hoveredDate === cell.date;
                const formattedLabel = format(parseISO(cell.date), "MMM d");
                const { data } = cell;

                return (
                  <Popover
                    key={cell.date}
                    open={isOpen}
                    onOpenChange={(nextOpen) => {
                      if (!nextOpen) {
                        setPinnedDate((prev) =>
                          prev === cell.date ? null : prev
                        );
                        setHoveredDate((prev) =>
                          prev === cell.date ? null : prev
                        );
                      }
                    }}
                  >
                    <PopoverTrigger asChild>
                      <button
                        type="button"
                        aria-label={`${formattedLabel} — ${LEVEL_LABELS[data.level]}`}
                        onMouseEnter={() => handleMouseEnter(cell.date)}
                        onMouseLeave={() => handleMouseLeave(cell.date)}
                        onClick={() =>
                          setPinnedDate((prev) =>
                            prev === cell.date ? null : cell.date
                          )
                        }
                        className={cn(
                          "aspect-square w-full rounded-[3px] transition-all focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-amber-400",
                          getHeatmapCellStyle(data.level),
                          isOpen && "ring-1 ring-amber-400"
                        )}
                      />
                    </PopoverTrigger>
                    <PopoverContent
                      side="top"
                      align="center"
                      onMouseEnter={() => handleMouseEnter(cell.date)}
                      onMouseLeave={() => handleMouseLeave(cell.date)}
                      onOpenAutoFocus={(e) => e.preventDefault()}
                      className="w-64 border border-[#27272A] bg-[#09090B] p-3 text-zinc-100 shadow-xl"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-[#27272A] pb-2">
                        <div>
                          <p className="font-mono text-xs font-semibold text-zinc-100">
                            {formattedLabel}
                          </p>
                          <p className="text-[11px] text-amber-300">
                            {LEVEL_LABELS[data.level]}
                          </p>
                        </div>
                        {data.isRestDay ? (
                          <span className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-200">
                            <Moon className="h-2.5 w-2.5" />
                            Rest Day
                          </span>
                        ) : (
                          <span className="font-mono text-[10px] text-zinc-500">
                            {cell.date}
                          </span>
                        )}
                      </div>

                      <div className="space-y-1.5 pt-2 text-xs text-zinc-300">
                        {data.workoutSplit && (
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 text-zinc-400">
                              <Dumbbell className="h-3 w-3 text-amber-400" />
                              Workout
                            </span>
                            <span className="font-mono text-zinc-100">
                              {data.workoutSplit}
                              {data.workoutFeel
                                ? ` · ${FEEL_LABELS[data.workoutFeel]}`
                                : ""}
                            </span>
                          </div>
                        )}

                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-zinc-400">
                            <CheckCircle2 className="h-3 w-3 text-amber-400" />
                            Habits
                          </span>
                          <span className="font-mono text-zinc-100">
                            {data.habitsDone} / {data.habitsTotal}
                          </span>
                        </div>

                        {(data.mealsCount > 0 || data.fuelCheck) && (
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 text-zinc-400">
                              <Utensils className="h-3 w-3 text-amber-400" />
                              Nutrition
                            </span>
                            <span className="font-mono text-zinc-100">
                              {data.mealsCount > 0
                                ? `${data.mealsCount} meal${data.mealsCount === 1 ? "" : "s"}`
                                : ""}
                              {data.mealsCount > 0 && data.fuelCheck ? " · " : ""}
                              {data.fuelCheck ? FUEL_LABELS[data.fuelCheck] : ""}
                            </span>
                          </div>
                        )}

                        {(data.energyRating !== null ||
                          data.bodyWeightKg !== null) && (
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5 text-zinc-400">
                              {data.energyRating !== null ? (
                                <Zap className="h-3 w-3 text-amber-400" />
                              ) : (
                                <Scale className="h-3 w-3 text-amber-400" />
                              )}
                              Check-in
                            </span>
                            <span className="font-mono text-zinc-100">
                              {data.energyRating !== null
                                ? `${data.energyRating}/5`
                                : ""}
                              {data.energyRating !== null &&
                              data.bodyWeightKg !== null
                                ? " · "
                                : ""}
                              {data.bodyWeightKg !== null
                                ? `${data.bodyWeightKg}kg`
                                : ""}
                            </span>
                          </div>
                        )}
                      </div>
                    </PopoverContent>
                  </Popover>
                );
              })}
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end gap-1.5 font-mono text-[10px] text-zinc-500">
          <span>Less</span>
          <span className="h-2.5 w-2.5 rounded-[2px] border border-[#27272A] bg-[#18181B]" />
          <span className="h-2.5 w-2.5 rounded-[2px] border border-amber-800 bg-amber-950" />
          <span className="h-2.5 w-2.5 rounded-[2px] bg-amber-600" />
          <span className="h-2.5 w-2.5 rounded-[2px] bg-amber-400" />
          <span>More</span>
        </div>
      </CardContent>
    </Card>
  );
}
