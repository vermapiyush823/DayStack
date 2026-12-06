"use client";

import { useMemo, useState } from "react";
import {
  addDays,
  format,
  parseISO,
  startOfWeek,
  subDays,
  subWeeks,
} from "date-fns";
import {
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Moon,
} from "lucide-react";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";
import { triggerHaptic } from "@/lib/haptics";
import type { WeeklySplitDay } from "@/lib/fitness-utils";
import type { FitnessHeatmapMap } from "@/hooks/useDailyLog";
import type { StudyItemDTO } from "@/hooks/useStudyItems";
import type { WorkTaskDTO } from "@/hooks/useWorkTasks";
import { BottomSheet } from "@/components/ui/bottom-sheet";

type ProgressFilter = "all" | "essentials" | "focus" | "work" | "prep" | "gym";
type RangeMode = "calendar_week" | "rolling_7d";

interface WeeklyProgressSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  localToday: string;
  essentialsCount: number;
  todaySummary: {
    completedCount: number;
    totalCount: number;
    progressPercent: number;
  };
  weeklySplit: WeeklySplitDay[];
  fitnessHeatmap: FitnessHeatmapMap;
  workTasks: WorkTaskDTO[];
  studyItems: StudyItemDTO[];
}

interface DayBarEntry {
  date: string;
  dayShort: string;
  dateLabel: string;
  value: number;
  essentialsDone: number;
  essentialsTotal: number;
  workDone: number;
  prepDone: number;
  focusDone: number;
  workoutCompleted: boolean;
  isRestDay: boolean;
  splitLabel: string | null;
  gymLevel: number;
  overallPercent: number;
  completedTitles: Array<{ id: string; title: string; kind: "work" | "prep" }>;
}

const FILTER_OPTIONS: Array<{
  id: ProgressFilter;
  label: string;
  color: string;
  activeClass: string;
  unit: string;
}> = [
  {
    id: "all",
    label: "All",
    color: "#FAFAFA",
    activeClass: "border-zinc-500 bg-zinc-800 text-zinc-50",
    unit: "%",
  },
  {
    id: "essentials",
    label: "Essentials",
    color: "#10B981",
    activeClass: "border-emerald-500/50 bg-emerald-500/15 text-emerald-300",
    unit: "",
  },
  {
    id: "focus",
    label: "Focus",
    color: "#38BDF8",
    activeClass: "border-sky-500/50 bg-sky-500/15 text-sky-300",
    unit: "",
  },
  {
    id: "work",
    label: "Work",
    color: "#6366F1",
    activeClass: "border-indigo-500/50 bg-indigo-500/15 text-indigo-300",
    unit: "",
  },
  {
    id: "prep",
    label: "Prep",
    color: "#10B981",
    activeClass: "border-emerald-500/50 bg-emerald-500/15 text-emerald-300",
    unit: "",
  },
  {
    id: "gym",
    label: "Gym",
    color: "#F59E0B",
    activeClass: "border-amber-500/50 bg-amber-500/15 text-amber-300",
    unit: "",
  },
];

export function WeeklyProgressSheet({
  open,
  onOpenChange,
  localToday,
  essentialsCount,
  todaySummary,
  weeklySplit,
  fitnessHeatmap,
  workTasks,
  studyItems,
}: WeeklyProgressSheetProps) {
  const [filter, setFilter] = useState<ProgressFilter>("all");
  const [rangeMode, setRangeMode] = useState<RangeMode>("calendar_week");
  const [weekOffset, setWeekOffset] = useState(0); // 0 = current week, 1 = last week, max 11
  const [selectedDate, setSelectedDate] = useState<string>(localToday);
  const [excludeRestDays, setExcludeRestDays] = useState(false);

  const activeFilterMeta =
    FILTER_OPTIONS.find((f) => f.id === filter) ?? FILTER_OPTIONS[0];

  const daysList = useMemo(() => {
    const todayDate = parseISO(localToday);
    const startDate =
      rangeMode === "calendar_week"
        ? subWeeks(startOfWeek(todayDate, { weekStartsOn: 1 }), weekOffset)
        : subDays(subWeeks(todayDate, weekOffset), 6);

    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(startDate, i);
      return format(d, "yyyy-MM-dd");
    });
  }, [localToday, rangeMode, weekOffset]);

  const workByDate = useMemo(() => {
    const map = new Map<string, WorkTaskDTO[]>();
    for (const task of workTasks) {
      if (!task.done || !task.completedDate) continue;
      const list = map.get(task.completedDate) ?? [];
      list.push(task);
      map.set(task.completedDate, list);
    }
    return map;
  }, [workTasks]);

  const prepByDate = useMemo(() => {
    const map = new Map<string, StudyItemDTO[]>();
    for (const item of studyItems) {
      if (!item.done || !item.completedDate) continue;
      const list = map.get(item.completedDate) ?? [];
      list.push(item);
      map.set(item.completedDate, list);
    }
    return map;
  }, [studyItems]);

  const chartData = useMemo<DayBarEntry[]>(() => {
    return daysList.map((dateStr) => {
      const dateObj = parseISO(dateStr);
      const dow = dateObj.getDay();
      const scheduledSplit = weeklySplit.find((s) => s.dayOfWeek === dow);
      const heat = fitnessHeatmap[dateStr];

      const essentialsDone = heat?.essentialsDone ?? 0;
      const essentialsTotal = Math.max(1, essentialsCount);
      const completedWork = workByDate.get(dateStr) ?? [];
      const completedPrep = prepByDate.get(dateStr) ?? [];
      const workDone = completedWork.length;
      const prepDone = completedPrep.length;
      const focusDone = workDone + prepDone;

      const workoutCompleted = Boolean(heat?.workoutCompleted);
      const isRestDay =
        Boolean(heat?.isRestDay) ||
        (Boolean(scheduledSplit?.isRestDay) && !workoutCompleted);
      const splitLabel = isRestDay
        ? "Rest Day"
        : (heat?.workoutSplit ?? scheduledSplit?.splitName ?? null);
      const gymLevel = heat?.level ?? 0;

      let overallPercent = 0;
      if (dateStr === localToday) {
        overallPercent = todaySummary.progressPercent;
      } else if (dateStr < localToday) {
        const workoutDenominator = isRestDay ? 0 : 1;
        const workoutNumerator = !isRestDay && workoutCompleted ? 1 : 0;
        const denom = essentialsTotal + focusDone + workoutDenominator;
        const num = Math.min(essentialsDone, essentialsTotal) + focusDone + workoutNumerator;
        overallPercent = denom > 0 ? Math.round((num / denom) * 100) : 0;
      }

      let value = 0;
      switch (filter) {
        case "all":
          value = overallPercent;
          break;
        case "essentials":
          value = essentialsDone;
          break;
        case "focus":
          value = focusDone;
          break;
        case "work":
          value = workDone;
          break;
        case "prep":
          value = prepDone;
          break;
        case "gym":
          value = gymLevel;
          break;
      }

      const completedTitles = [
        ...completedWork.map((t) => ({
          id: t._id,
          title: t.title,
          kind: "work" as const,
        })),
        ...completedPrep.map((i) => ({
          id: i._id,
          title: i.title,
          kind: "prep" as const,
        })),
      ];

      return {
        date: dateStr,
        dayShort: format(dateObj, "EEE"),
        dateLabel: format(dateObj, "EEE, MMM d"),
        value,
        essentialsDone,
        essentialsTotal,
        workDone,
        prepDone,
        focusDone,
        workoutCompleted,
        isRestDay,
        splitLabel,
        gymLevel,
        overallPercent,
        completedTitles,
      };
    });
  }, [
    daysList,
    weeklySplit,
    fitnessHeatmap,
    essentialsCount,
    workByDate,
    prepByDate,
    localToday,
    todaySummary.progressPercent,
    filter,
  ]);

  const visibleChartData = useMemo(
    () =>
      excludeRestDays
        ? chartData.filter((d) => !d.isRestDay)
        : chartData,
    [chartData, excludeRestDays]
  );

  const activeDayEntry = useMemo(() => {
    const matched = visibleChartData.find((d) => d.date === selectedDate);
    if (matched) return matched;
    const todayMatch = visibleChartData.find((d) => d.date === localToday);
    return todayMatch ?? visibleChartData[visibleChartData.length - 1] ?? null;
  }, [visibleChartData, selectedDate, localToday]);

  const summaryStats = useMemo(() => {
    const pastOrToday = visibleChartData.filter((d) => d.date <= localToday);
    const activeDays = pastOrToday.filter((d) => d.value > 0).length;
    const totalVal = pastOrToday.reduce((sum, d) => sum + d.value, 0);
    const avgVal =
      pastOrToday.length > 0 ? Math.round(totalVal / pastOrToday.length) : 0;
    const bestDay = pastOrToday.reduce<DayBarEntry | null>(
      (best, d) => (!best || d.value > best.value ? d : best),
      null
    );

    return {
      activeDays,
      totalVal,
      avgVal,
      bestDayLabel: bestDay && bestDay.value > 0 ? bestDay.dayShort : "—",
    };
  }, [visibleChartData, localToday]);

  const rangeLabel = useMemo(() => {
    if (daysList.length === 0) return "";
    const start = parseISO(daysList[0]);
    const end = parseISO(daysList[daysList.length - 1]);
    return `${format(start, "MMM d")} – ${format(end, "MMM d")}`;
  }, [daysList]);

  const yAxisDomain: [number, number | "auto"] =
    filter === "all"
      ? [0, 100]
      : filter === "gym"
        ? [0, 3]
        : filter === "essentials"
          ? [0, Math.max(1, essentialsCount)]
          : [0, "auto"];

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Weekly Breakdown"
      description="Tap any bar to inspect that day's completions"
    >
      <div className="space-y-4">
        {/* Week Navigator & Range Mode */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                triggerHaptic("light");
                setWeekOffset((prev) => Math.min(11, prev + 1));
              }}
              disabled={weekOffset >= 11}
              aria-label="Previous week"
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[#27272A] bg-[#09090B] text-zinc-300 disabled:opacity-35 active:scale-[0.95]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[112px] text-center font-mono text-xs font-medium text-zinc-200">
              {rangeLabel}
            </span>
            <button
              type="button"
              onClick={() => {
                triggerHaptic("light");
                setWeekOffset((prev) => Math.max(0, prev - 1));
              }}
              disabled={weekOffset === 0}
              aria-label="Next week"
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[#27272A] bg-[#09090B] text-zinc-300 disabled:opacity-35 active:scale-[0.95]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-[#27272A] bg-[#09090B] p-0.5">
            <button
              type="button"
              onClick={() => {
                triggerHaptic("light");
                setRangeMode("calendar_week");
              }}
              className={cn(
                "min-h-[34px] rounded-lg px-2.5 text-[11px] font-medium transition-colors",
                rangeMode === "calendar_week"
                  ? "bg-zinc-800 text-zinc-100"
                  : "text-zinc-500"
              )}
            >
              Mon–Sun
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic("light");
                setRangeMode("rolling_7d");
              }}
              className={cn(
                "min-h-[34px] rounded-lg px-2.5 text-[11px] font-medium transition-colors",
                rangeMode === "rolling_7d"
                  ? "bg-zinc-800 text-zinc-100"
                  : "text-zinc-500"
              )}
            >
              Last 7d
            </button>
          </div>
        </div>

        {/* Pillar / Metric Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  triggerHaptic("light");
                  setFilter(opt.id);
                }}
                className={cn(
                  "min-h-[38px] shrink-0 rounded-xl border px-3 text-xs font-medium transition-all active:scale-[0.96]",
                  active
                    ? opt.activeClass
                    : "border-[#27272A] bg-[#09090B] text-zinc-400"
                )}
              >
                {opt.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              triggerHaptic("light");
              setExcludeRestDays((v) => !v);
            }}
            className={cn(
              "min-h-[38px] shrink-0 rounded-xl border px-3 text-xs font-medium transition-all active:scale-[0.96]",
              excludeRestDays
                ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                : "border-[#27272A] bg-[#09090B] text-zinc-500"
            )}
          >
            Training Days Only
          </button>
        </div>

        {/* 7-Day Bar Graph */}
        <div className="rounded-2xl border border-[#27272A] bg-[#09090B] p-3 pt-4">
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={visibleChartData}
                margin={{ top: 6, right: 6, left: -24, bottom: 0 }}
              >
                <XAxis
                  dataKey="dayShort"
                  tick={{ fill: "#A1A1AA", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={yAxisDomain}
                  allowDecimals={false}
                  tick={{ fill: "#71717A", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <RechartsTooltip
                  cursor={{ fill: "#27272A", opacity: 0.35 }}
                  contentStyle={{
                    backgroundColor: "#18181B",
                    border: "1px solid #27272A",
                    borderRadius: "10px",
                    fontSize: "11px",
                    color: "#FAFAFA",
                  }}
                  formatter={(val) => [
                    `${val}${activeFilterMeta.unit}`,
                    activeFilterMeta.label,
                  ]}
                  labelFormatter={(_label, payload) => {
                    const entry = payload?.[0]?.payload as DayBarEntry | undefined;
                    return entry?.dateLabel ?? "";
                  }}
                />
                <Bar
                  dataKey="value"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                  onClick={(barData) => {
                    const entry = barData as unknown as DayBarEntry;
                    if (entry?.date) {
                      triggerHaptic("light");
                      setSelectedDate(entry.date);
                    }
                  }}
                >
                  {visibleChartData.map((entry) => {
                    const isSelected = activeDayEntry?.date === entry.date;
                    const isFuture = entry.date > localToday;
                    return (
                      <Cell
                        key={entry.date}
                        cursor="pointer"
                        fill={activeFilterMeta.color}
                        fillOpacity={
                          isFuture ? 0.15 : isSelected ? 1 : 0.45
                        }
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Compact Weekly KPI Strip */}
          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[#27272A]/80 pt-3 text-center">
            <div>
              <p className="font-mono text-[10px] uppercase text-zinc-500">
                {filter === "all" ? "Avg Score" : "Total"}
              </p>
              <p className="font-mono text-sm font-bold text-zinc-100">
                {filter === "all"
                  ? `${summaryStats.avgVal}%`
                  : summaryStats.totalVal}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase text-zinc-500">
                Active Days
              </p>
              <p className="font-mono text-sm font-bold text-zinc-100">
                {summaryStats.activeDays}/{visibleChartData.length}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase text-zinc-500">
                Best Day
              </p>
              <p className="font-mono text-sm font-bold text-zinc-100">
                {summaryStats.bestDayLabel}
              </p>
            </div>
          </div>
        </div>

        {/* Selected Day Breakdown */}
        {activeDayEntry && (
          <div className="space-y-2.5 rounded-2xl border border-[#27272A] bg-[#09090B] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-zinc-100">
                {activeDayEntry.dateLabel}
              </span>
              <span className="font-mono text-xs text-zinc-400">
                {activeDayEntry.overallPercent}% overall
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
              <span className="rounded-lg border border-[#27272A] bg-[#18181B] px-2 py-1 text-emerald-300">
                Essentials {activeDayEntry.essentialsDone}/
                {activeDayEntry.essentialsTotal}
              </span>
              <span className="rounded-lg border border-[#27272A] bg-[#18181B] px-2 py-1 text-indigo-300">
                Work {activeDayEntry.workDone}
              </span>
              <span className="rounded-lg border border-[#27272A] bg-[#18181B] px-2 py-1 text-emerald-300">
                Prep {activeDayEntry.prepDone}
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg border border-[#27272A] bg-[#18181B] px-2 py-1 text-amber-300">
                {activeDayEntry.isRestDay ? (
                  <Moon className="h-3 w-3" />
                ) : (
                  <Dumbbell className="h-3 w-3" />
                )}
                {activeDayEntry.isRestDay
                  ? "Rest Day"
                  : activeDayEntry.workoutCompleted
                    ? `${activeDayEntry.splitLabel || "Workout"} ✓`
                    : `${activeDayEntry.splitLabel || "No lift"}`}
              </span>
            </div>

            {activeDayEntry.completedTitles.length > 0 && (
              <ul className="space-y-1 border-t border-[#27272A]/70 pt-2">
                {activeDayEntry.completedTitles.slice(0, 5).map((entry) => (
                  <li
                    key={`${entry.kind}-${entry.id}`}
                    className="flex items-center gap-2 text-xs text-zinc-300"
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 shrink-0 rounded-full",
                        entry.kind === "work"
                          ? "bg-indigo-400"
                          : "bg-emerald-400"
                      )}
                    />
                    <span className="truncate">{entry.title}</span>
                  </li>
                ))}
                {activeDayEntry.completedTitles.length > 5 && (
                  <li className="font-mono text-[10px] text-zinc-500">
                    +{activeDayEntry.completedTitles.length - 5} more completed
                  </li>
                )}
              </ul>
            )}
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
