"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { motion, type PanInfo } from "framer-motion";
import {
  BarChart3,
  Check,
  ChevronRight,
  CupSoda,
  Droplets,
  Dumbbell,
  Moon,
  Pencil,
  Pill,
  Plus,
  Sparkles,
  Trash2,
  Utensils,
} from "lucide-react";
import { toast } from "sonner";
import { triggerHaptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import {
  DAY_NAMES_FULL,
  DEFAULT_ESSENTIALS,
  DEFAULT_WEEKLY_SPLIT,
} from "@/lib/fitness-utils";
import { useDailyLog, useUpsertDailyLog } from "@/hooks/useDailyLog";
import { useStudyItems, useUpdateStudyItem } from "@/hooks/useStudyItems";
import {
  useUpdateUserPreferences,
  useUserPreferences,
} from "@/hooks/useUserPreferences";
import { useUpdateWorkTask, useWorkTasks } from "@/hooks/useWorkTasks";
import { WorkoutSessionSheet } from "@/components/gym/WorkoutSessionSheet";
import { WeeklyProgressSheet } from "@/components/today/WeeklyProgressSheet";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const emptySubscribe = () => () => {};

function getEssentialIcon(label: string) {
  const lower = label.toLowerCase();
  if (lower.includes("creatine") || lower.includes("supp") || lower.includes("vit")) {
    return Pill;
  }
  if (lower.includes("whey") || lower.includes("shake") || lower.includes("protein")) {
    return CupSoda;
  }
  if (lower.includes("water") || lower.includes("hydrat")) {
    return Droplets;
  }
  if (lower.includes("meal") || lower.includes("food") || lower.includes("eat")) {
    return Utensils;
  }
  if (lower.includes("sleep") || lower.includes("rest")) {
    return Moon;
  }
  return Sparkles;
}

interface UnifiedFocusItem {
  id: string;
  kind: "work" | "prep";
  title: string;
  done: boolean;
  subtitle?: string;
}

function FocusSwipeRow({
  item,
  onToggle,
}: {
  item: UnifiedFocusItem;
  onToggle: (item: UnifiedFocusItem) => void;
}) {
  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.x > 64) {
      onToggle(item);
    }
  };

  return (
    <motion.div
      drag="x"
      dragConstraints={{ left: 0, right: 84 }}
      dragElastic={0.18}
      dragSnapToOrigin
      onDragEnd={handleDragEnd}
      whileTap={{ scale: 0.985 }}
      className="flex min-h-[52px] items-center gap-2 rounded-xl border border-[#27272A] bg-[#18181B] px-2 pr-3.5 transition-colors"
    >
      <button
        type="button"
        onClick={() => onToggle(item)}
        aria-label={item.done ? `Uncheck ${item.title}` : `Complete ${item.title}`}
        className="flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl transition-transform duration-100 active:scale-[0.9]"
      >
        <span
          className={cn(
            "flex h-6 w-6 items-center justify-center rounded-full border transition-all",
            item.done
              ? item.kind === "work"
                ? "border-indigo-500 bg-indigo-500 text-white"
                : "border-emerald-500 bg-emerald-500 text-zinc-950"
              : "border-zinc-600 bg-[#09090B]"
          )}
        >
          {item.done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
        </span>
      </button>

      <div className="min-w-0 flex-1 py-2">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "h-2 w-2 shrink-0 rounded-full",
              item.kind === "work" ? "bg-indigo-500" : "bg-emerald-500"
            )}
          />
          <p
            className={cn(
              "truncate text-sm font-medium",
              item.done ? "text-zinc-500 line-through" : "text-zinc-100"
            )}
          >
            {item.title}
          </p>
        </div>
        {item.subtitle && (
          <p className="mt-0.5 pl-4 font-mono text-[10px] text-zinc-500">
            {item.subtitle}
          </p>
        )}
      </div>

      <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
        {item.kind === "work" ? "Work" : "Prep"}
      </span>
    </motion.div>
  );
}

export function TodayDashboard() {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const now = mounted ? new Date() : new Date(2026, 0, 1);
  const localToday = format(now, "yyyy-MM-dd");
  const formattedDate = format(now, "EEE, MMM d");
  const dayOfWeek = now.getDay();

  const { data: prefs } = useUserPreferences();
  const updatePrefs = useUpdateUserPreferences();
  const { data: dailyData, isLoading: dailyLoading } = useDailyLog(localToday);
  const upsertDailyLog = useUpsertDailyLog(localToday);
  const { data: workData, isLoading: workLoading } = useWorkTasks();
  const updateWorkTask = useUpdateWorkTask();
  const { data: studyData, isLoading: studyLoading } = useStudyItems();
  const updateStudyItem = useUpdateStudyItem();

  const [workoutSheetOpen, setWorkoutSheetOpen] = useState(false);
  const [essentialsSheetOpen, setEssentialsSheetOpen] = useState(false);
  const [progressSheetOpen, setProgressSheetOpen] = useState(false);
  const [newEssentialInput, setNewEssentialInput] = useState("");

  const essentials = useMemo(
    () =>
      prefs?.essentials && prefs.essentials.length > 0
        ? prefs.essentials
        : DEFAULT_ESSENTIALS,
    [prefs]
  );

  const weeklySplit = useMemo(
    () =>
      prefs?.weeklySplit && prefs.weeklySplit.length === 7
        ? prefs.weeklySplit
        : DEFAULT_WEEKLY_SPLIT,
    [prefs]
  );

  const scheduledDay = useMemo(
    () =>
      weeklySplit.find((d) => d.dayOfWeek === dayOfWeek) ??
      DEFAULT_WEEKLY_SPLIT[dayOfWeek],
    [weeklySplit, dayOfWeek]
  );

  const dailyLog = dailyData?.log ?? {
    userId: "",
    date: localToday,
    completedEssentials: [],
    isRestDay: false,
    bodyWeightKg: null,
    loggedMeals: [],
    workout: {
      completed: false,
      splitName: "",
      feel: null,
      note: "",
      completedExercises: [],
    },
  };

  const completedEssentials = dailyLog.completedEssentials;
  const effectiveIsRestDay =
    dailyLog.isRestDay ||
    (scheduledDay.isRestDay && !dailyLog.workout.splitName?.trim());
  const displaySplitName =
    dailyLog.workout.splitName?.trim() || scheduledDay.splitName;

  // Build unified Today's Focus (Work + Prep pinned) capped at 5
  const { visibleFocusItems, totalFocusCount } = useMemo(() => {
    const workFocus: UnifiedFocusItem[] = (workData?.tasks ?? [])
      .filter((t) => t.bucket === "today" || t.pinnedToToday)
      .map((t) => ({
        id: t._id,
        kind: "work" as const,
        title: t.title,
        done: t.done,
      }));

    const trackMap = new Map(
      (studyData?.tracks ?? []).map((tr) => [tr._id, tr.name])
    );

    const prepFocus: UnifiedFocusItem[] = (studyData?.items ?? [])
      .filter((item) => item.pinnedToToday)
      .map((item) => ({
        id: item._id,
        kind: "prep" as const,
        title: item.title,
        done: item.done,
        subtitle: item.trackId ? trackMap.get(item.trackId) : undefined,
      }));

    const combined = [...workFocus, ...prepFocus].sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      return 0;
    });

    return {
      visibleFocusItems: combined.slice(0, 5),
      totalFocusCount: combined.length,
    };
  }, [workData?.tasks, studyData?.items, studyData?.tracks]);

  // Daily progress calculation (Today's Focus + Essentials + Workout)
  const essentialsDoneCount = essentials.filter((e) =>
    completedEssentials.includes(e)
  ).length;
  const focusDoneCount = visibleFocusItems.filter((i) => i.done).length;
  const focusTotalCount = visibleFocusItems.length;
  const workoutTotalCount = effectiveIsRestDay ? 0 : 1;
  const workoutDoneCount =
    !effectiveIsRestDay && dailyLog.workout.completed ? 1 : 0;

  const totalCount = essentials.length + focusTotalCount + workoutTotalCount;
  const completedCount =
    essentialsDoneCount + focusDoneCount + workoutDoneCount;
  const progressRatio = totalCount > 0 ? completedCount / totalCount : 0;
  const progressPercent = Math.round(progressRatio * 100);

  const ringRadius = 34;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - progressRatio);

  const handleToggleEssential = (label: string) => {
    const exists = completedEssentials.includes(label);
    triggerHaptic(exists ? "light" : "medium");
    const next = exists
      ? completedEssentials.filter((e) => e !== label)
      : [...completedEssentials, label];
    upsertDailyLog.mutate({ completedEssentials: next });
  };

  const handleQuickCompleteWorkout = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextCompleted = !dailyLog.workout.completed;
    triggerHaptic(nextCompleted ? "success" : "light");
    const hasSplitOverride =
      Boolean(dailyLog.workout.splitName?.trim()) &&
      dailyLog.workout.splitName.trim().toLowerCase() !==
        scheduledDay.splitName.toLowerCase();
    const activeSplit = hasSplitOverride
      ? (weeklySplit.find(
          (s) => s.splitName.toLowerCase() === displaySplitName.toLowerCase()
        ) ?? scheduledDay)
      : scheduledDay;

    const existingExercises = dailyLog.workout.completedExercises ?? [];
    const nextExercises =
      existingExercises.length > 0
        ? existingExercises.map((ex) => ({
            ...ex,
            done: nextCompleted ? true : ex.done,
          }))
        : activeSplit.exercises.map((ex) => ({
            name: ex.name,
            weightKg: ex.lastWeightKg,
            done: nextCompleted,
          }));

    upsertDailyLog.mutate({
      isRestDay: false,
      workout: {
        ...dailyLog.workout,
        completed: nextCompleted,
        splitName: displaySplitName,
        completedExercises: nextExercises,
      },
    });
  };

  const handleToggleFocusItem = (item: UnifiedFocusItem) => {
    triggerHaptic(item.done ? "light" : "medium");
    if (item.kind === "work") {
      updateWorkTask.mutate({
        id: item.id,
        data: { done: !item.done, localDate: localToday },
      });
    } else {
      updateStudyItem.mutate({
        id: item.id,
        data: { done: !item.done, localDate: localToday },
      });
    }
  };

  const handleBumpTemplateWeight = (
    targetDayOfWeek: number,
    exerciseName: string,
    nextWeightKg: number
  ) => {
    const updatedSplit = weeklySplit.map((day) => {
      if (day.dayOfWeek !== targetDayOfWeek) return day;
      return {
        ...day,
        exercises: day.exercises.map((ex) =>
          ex.name.toLowerCase() === exerciseName.toLowerCase()
            ? { ...ex, lastWeightKg: nextWeightKg }
            : ex
        ),
      };
    });
    updatePrefs.mutate({ weeklySplit: updatedSplit });
  };

  const handleAddEssential = (e: React.FormEvent) => {
    e.preventDefault();
    const val = newEssentialInput.trim();
    if (!val) return;
    if (essentials.some((item) => item.toLowerCase() === val.toLowerCase())) {
      toast.error("Already in your essentials");
      return;
    }
    updatePrefs.mutate({ essentials: [...essentials, val] });
    setNewEssentialInput("");
  };

  const handleRemoveEssential = (label: string) => {
    if (essentials.length <= 1) {
      toast.error("Keep at least 1 essential");
      return;
    }
    updatePrefs.mutate({
      essentials: essentials.filter((item) => item !== label),
    });
  };

  const isLoading = !mounted || dailyLoading || workLoading || studyLoading;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-28 animate-pulse rounded-2xl border border-[#27272A] bg-[#18181B]" />
        <div className="h-24 animate-pulse rounded-2xl border border-[#27272A] bg-[#18181B]" />
        <div className="h-24 animate-pulse rounded-2xl border border-[#27272A] bg-[#18181B]" />
        <div className="h-44 animate-pulse rounded-2xl border border-[#27272A] bg-[#18181B]" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* 1. Hero Progress Card (Clickable -> Weekly Breakdown Sheet) */}
      <button
        type="button"
        onClick={() => {
          triggerHaptic("light");
          setProgressSheetOpen(true);
        }}
        className="flex w-full items-center justify-between gap-4 rounded-2xl border border-[#27272A] bg-[#18181B] p-4 text-left shadow-sm transition-transform duration-100 hover:border-zinc-700 active:scale-[0.98]"
      >
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <p className="font-mono text-xs uppercase tracking-wider text-zinc-400">
              {formattedDate}
            </p>
            <span className="inline-flex items-center gap-1 rounded-md border border-[#27272A] bg-[#09090B] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
              <BarChart3 className="h-2.5 w-2.5 text-zinc-400" />
              Week
            </span>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-zinc-50">
            {progressPercent === 100
              ? "Day Complete"
              : `${completedCount} of ${totalCount} done`}
          </h2>
          <div className="flex flex-wrap items-center gap-2 pt-0.5 font-mono text-[11px] text-zinc-400">
            <span>
              Essentials {essentialsDoneCount}/{essentials.length}
            </span>
            <span className="text-zinc-700">•</span>
            <span>
              Focus {focusDoneCount}/{focusTotalCount}
            </span>
            {!effectiveIsRestDay && (
              <>
                <span className="text-zinc-700">•</span>
                <span
                  className={
                    dailyLog.workout.completed
                      ? "text-amber-400"
                      : "text-zinc-400"
                  }
                >
                  {dailyLog.workout.completed ? "Lifted" : "Lift pending"}
                </span>
              </>
            )}
          </div>
        </div>

        {/* SVG Circular Progress Ring */}
        <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
          <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
            <circle
              cx="40"
              cy="40"
              r={ringRadius}
              fill="none"
              stroke="#27272A"
              strokeWidth="6"
            />
            <motion.circle
              cx="40"
              cy="40"
              r={ringRadius}
              fill="none"
              stroke={progressPercent === 100 ? "#10B981" : "#FAFAFA"}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              initial={{ strokeDashoffset: ringCircumference }}
              animate={{ strokeDashoffset: ringDashOffset }}
              transition={{ type: "spring", stiffness: 160, damping: 24 }}
            />
          </svg>
          <span className="absolute font-mono text-sm font-bold text-zinc-100">
            {progressPercent}%
          </span>
        </div>
      </button>

      {/* 2. Essentials Bubble Row */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Essentials
          </h3>
          <button
            type="button"
            onClick={() => setEssentialsSheetOpen(true)}
            aria-label="Edit essentials"
            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-zinc-500 transition-colors hover:text-zinc-200 active:scale-[0.95]"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-start gap-3 overflow-x-auto no-scrollbar pb-1">
          {essentials.map((label) => {
            const isDone = completedEssentials.includes(label);
            const Icon = getEssentialIcon(label);

            return (
              <motion.button
                key={label}
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={() => handleToggleEssential(label)}
                className="flex min-w-[64px] shrink-0 flex-col items-center gap-1.5"
              >
                <motion.div
                  animate={{
                    scale: isDone ? [1, 1.08, 1] : 1,
                  }}
                  transition={{ type: "spring", stiffness: 400, damping: 20 }}
                  className={cn(
                    "relative flex h-[52px] w-[52px] items-center justify-center rounded-full border transition-colors",
                    isDone
                      ? "border-emerald-500/60 bg-emerald-500/20 text-emerald-300 shadow-[0_0_16px_-4px_rgba(16,185,129,0.45)]"
                      : "border-[#27272A] bg-[#18181B] text-zinc-400"
                  )}
                >
                  <Icon className="h-5 w-5" />
                  {isDone && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", stiffness: 500, damping: 25 }}
                      className="absolute -right-0.5 -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#09090B] bg-emerald-500 text-zinc-950"
                    >
                      <Check className="h-3 w-3 stroke-[3]" />
                    </motion.span>
                  )}
                </motion.div>
                <span
                  className={cn(
                    "max-w-[68px] truncate text-[11px] font-medium",
                    isDone ? "text-zinc-200" : "text-zinc-500"
                  )}
                >
                  {label}
                </span>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* 3. Today's Split Card */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Today&apos;s Split
          </h3>
          <Link
            href="/gym"
            className="font-mono text-[11px] text-amber-400 hover:text-amber-300"
          >
            Gym tab →
          </Link>
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => setWorkoutSheetOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setWorkoutSheetOpen(true);
            }
          }}
          className={cn(
            "flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border p-4 transition-all active:scale-[0.98] duration-100",
            dailyLog.workout.completed
              ? "border-amber-500/40 bg-amber-500/10"
              : "border-[#27272A] bg-[#18181B]"
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={cn(
                "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border",
                effectiveIsRestDay
                  ? "border-zinc-700 bg-zinc-900 text-zinc-400"
                  : dailyLog.workout.completed
                    ? "border-amber-500/50 bg-amber-500 text-zinc-950"
                    : "border-amber-500/30 bg-amber-500/10 text-amber-400"
              )}
            >
              {effectiveIsRestDay ? (
                <Moon className="h-5 w-5" />
              ) : (
                <Dumbbell className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[11px] text-zinc-400">
                {DAY_NAMES_FULL[dayOfWeek]}
              </p>
              <p className="truncate text-base font-semibold text-zinc-50">
                {effectiveIsRestDay ? "Rest Day" : displaySplitName}
              </p>
            </div>
          </div>

          {effectiveIsRestDay ? (
            <span className="inline-flex min-h-[48px] items-center gap-1 rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 text-xs font-medium text-zinc-300">
              View
              <ChevronRight className="h-4 w-4 text-zinc-500" />
            </span>
          ) : (
            <button
              type="button"
              onClick={handleQuickCompleteWorkout}
              className={cn(
                "min-h-[48px] shrink-0 rounded-xl px-4 text-xs font-semibold transition-transform duration-100 active:scale-[0.95]",
                dailyLog.workout.completed
                  ? "border border-amber-500/40 bg-amber-500/20 text-amber-200"
                  : "bg-amber-500 text-zinc-950 hover:bg-amber-400"
              )}
            >
              {dailyLog.workout.completed ? "Done ✓" : "Mark Done"}
            </button>
          )}
        </div>
      </section>

      {/* 4. Today's Focus (Max 5 items) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Today&apos;s Focus
          </h3>
          {totalFocusCount > 5 && (
            <span className="font-mono text-[11px] text-zinc-500">
              Showing 5 of {totalFocusCount}
            </span>
          )}
        </div>

        {visibleFocusItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#27272A] bg-[#18181B]/60 p-6 text-center">
            <p className="text-sm font-medium text-zinc-300">
              Clear slate for today
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Tap + below to add a task, or pin a topic from Prep.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {visibleFocusItems.map((item) => (
              <FocusSwipeRow
                key={`${item.kind}-${item.id}`}
                item={item}
                onToggle={handleToggleFocusItem}
              />
            ))}
          </div>
        )}
      </section>

      {/* Weekly Progress Bar Graph Sheet */}
      <WeeklyProgressSheet
        open={progressSheetOpen}
        onOpenChange={setProgressSheetOpen}
        localToday={localToday}
        essentialsCount={essentials.length}
        todaySummary={{
          completedCount,
          totalCount,
          progressPercent,
        }}
        weeklySplit={weeklySplit}
        fitnessHeatmap={dailyData?.heatmap ?? {}}
        workTasks={workData?.tasks ?? []}
        studyItems={studyData?.items ?? []}
      />

      {/* Workout Checklist Sheet */}
      <WorkoutSessionSheet
        open={workoutSheetOpen}
        onOpenChange={setWorkoutSheetOpen}
        dailyLog={dailyLog}
        scheduledDay={scheduledDay}
        allSplits={weeklySplit}
        onUpdateLog={(payload) => upsertDailyLog.mutate(payload)}
        onBumpTemplateWeight={handleBumpTemplateWeight}
      />

      {/* Customize Essentials Sheet */}
      <BottomSheet
        open={essentialsSheetOpen}
        onOpenChange={setEssentialsSheetOpen}
        title="Customize Essentials"
        description="Daily one-tap bubbles shown on Today"
      >
        <div className="space-y-4">
          <form onSubmit={handleAddEssential} className="flex gap-2">
            <Input
              value={newEssentialInput}
              onChange={(e) => setNewEssentialInput(e.target.value)}
              placeholder="Add essential (e.g. Magnesium)"
              className="h-12 flex-1 border-[#27272A] bg-[#09090B] text-sm text-zinc-100 select-text"
            />
            <Button
              type="submit"
              disabled={!newEssentialInput.trim()}
              className="min-h-[48px] rounded-xl bg-emerald-500 px-4 text-zinc-950 hover:bg-emerald-400 active:scale-[0.96]"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </form>

          <div className="space-y-2">
            {essentials.map((label) => (
              <div
                key={label}
                className="flex min-h-[48px] items-center justify-between rounded-xl border border-[#27272A] bg-[#09090B] px-3.5"
              >
                <span className="text-sm font-medium text-zinc-200">
                  {label}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveEssential(label)}
                  aria-label={`Remove ${label}`}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-zinc-500 hover:text-red-400 active:scale-[0.95]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
