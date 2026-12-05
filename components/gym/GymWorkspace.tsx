"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { format } from "date-fns";
import {
  ArrowLeftRight,
  Check,
  Dumbbell,
  Minus,
  Moon,
  Pencil,
  Plus,
  SlidersHorizontal,
  Trash2,
  Utensils,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { triggerHaptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import {
  DAY_NAMES_FULL,
  DAY_NAMES_SHORT,
  DEFAULT_MEAL_STAPLES,
  DEFAULT_WEEKLY_SPLIT,
  WORKOUT_FEELS,
  type MealStaple,
  type WeeklySplitDay,
  type WorkoutFeel,
} from "@/lib/fitness-utils";
import {
  useDailyLog,
  useUpsertDailyLog,
  type CompletedExerciseDTO,
} from "@/hooks/useDailyLog";
import {
  useUpdateUserPreferences,
  useUserPreferences,
} from "@/hooks/useUserPreferences";
import { useDayStackShell } from "@/components/shell/AppShell";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GymHeatmap } from "./GymHeatmap";
import { SparseWeightCard } from "./SparseWeightCard";
import { WeeklySplitEditorSheet } from "./WeeklySplitEditorSheet";
import { resolveActiveWorkoutExercises } from "./WorkoutSessionSheet";

const emptySubscribe = () => () => {};

export function GymWorkspace() {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const { setHeaderOverride } = useDayStackShell();

  const now = mounted ? new Date() : new Date(2026, 0, 1);
  const localToday = format(now, "yyyy-MM-dd");
  const dayOfWeek = now.getDay();

  const { data: prefs } = useUserPreferences();
  const updatePrefs = useUpdateUserPreferences();
  const { data: dailyData, isLoading } = useDailyLog(localToday);
  const upsertDailyLog = useUpsertDailyLog(localToday);

  const [editingWeightName, setEditingWeightName] = useState<string | null>(
    null
  );
  const [splitEditorOpen, setSplitEditorOpen] = useState(false);
  const [switchSplitOpen, setSwitchSplitOpen] = useState(false);
  const [otherMealOpen, setOtherMealOpen] = useState(false);
  const [staplesEditorOpen, setStaplesEditorOpen] = useState(false);

  // Other meal form state
  const [otherMealName, setOtherMealName] = useState("");
  const [otherMealKcal, setOtherMealKcal] = useState("");
  const [otherMealProtein, setOtherMealProtein] = useState("");

  // Edit staples state
  const [newStapleName, setNewStapleName] = useState("");
  const [newStapleNote, setNewStapleNote] = useState("");

  useEffect(() => {
    setHeaderOverride({
      title: "Gym",
      rightAction: {
        label: "Edit Weekly Split",
        icon: <SlidersHorizontal className="h-5 w-5" />,
        onClick: () => setSplitEditorOpen(true),
      },
    });
    return () => setHeaderOverride(null);
  }, [setHeaderOverride]);

  const weeklySplit = useMemo(
    () =>
      prefs?.weeklySplit && prefs.weeklySplit.length === 7
        ? prefs.weeklySplit
        : DEFAULT_WEEKLY_SPLIT,
    [prefs]
  );

  const mealStaples: MealStaple[] = useMemo(
    () =>
      prefs?.mealStaples && prefs.mealStaples.length > 0
        ? prefs.mealStaples
        : DEFAULT_MEAL_STAPLES,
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

  const activeSplitName =
    dailyLog.workout.splitName?.trim() || scheduledDay.splitName;
  const hasSplitOverride =
    Boolean(dailyLog.workout.splitName?.trim()) &&
    dailyLog.workout.splitName.trim().toLowerCase() !==
      scheduledDay.splitName.toLowerCase();
  const activeSplitDay = hasSplitOverride
    ? (weeklySplit.find(
        (d) => d.splitName.toLowerCase() === activeSplitName.toLowerCase()
      ) ?? scheduledDay)
    : scheduledDay;

  const effectiveIsRestDay =
    dailyLog.isRestDay ||
    (scheduledDay.isRestDay && !dailyLog.workout.splitName?.trim());

  const exercises = resolveActiveWorkoutExercises(dailyLog, activeSplitDay);

  const buildNextExercises = (
    overrideName?: string,
    patch?: Partial<CompletedExerciseDTO>
  ): CompletedExerciseDTO[] =>
    exercises.map((ex) => {
      const base: CompletedExerciseDTO = {
        name: ex.name,
        weightKg: ex.weightKg,
        done: ex.done,
      };
      if (overrideName && ex.name === overrideName && patch) {
        return { ...base, ...patch };
      }
      return base;
    });

  const handleToggleExercise = (name: string) => {
    const target = exercises.find((ex) => ex.name === name);
    if (!target) return;
    triggerHaptic(target.done ? "light" : "medium");
    upsertDailyLog.mutate({
      isRestDay: false,
      workout: {
        ...dailyLog.workout,
        splitName: activeSplitName,
        completedExercises: buildNextExercises(name, { done: !target.done }),
      },
    });
  };

  const handleStepWeight = (name: string, delta: number) => {
    triggerHaptic("light");
    const target = exercises.find((ex) => ex.name === name);
    const current = target?.weightKg ?? 0;
    const nextWeight = Math.max(0, Math.round((current + delta) * 10) / 10);

    upsertDailyLog.mutate({
      isRestDay: false,
      workout: {
        ...dailyLog.workout,
        splitName: activeSplitName,
        completedExercises: buildNextExercises(name, { weightKg: nextWeight }),
      },
    });

    const updatedSplit = weeklySplit.map((day) => {
      if (day.dayOfWeek !== activeSplitDay.dayOfWeek) return day;
      return {
        ...day,
        exercises: day.exercises.map((ex) =>
          ex.name.toLowerCase() === name.toLowerCase()
            ? { ...ex, lastWeightKg: nextWeight }
            : ex
        ),
      };
    });
    updatePrefs.mutate({ weeklySplit: updatedSplit });
  };

  const handleSelectFeel = (feel: WorkoutFeel) => {
    const nextFeel = dailyLog.workout.feel === feel ? null : feel;
    upsertDailyLog.mutate({
      workout: {
        ...dailyLog.workout,
        splitName: activeSplitName,
        feel: nextFeel,
        completedExercises: buildNextExercises(),
      },
    });
  };

  const handleFinishWorkout = () => {
    const nextCompleted = !dailyLog.workout.completed;
    triggerHaptic(nextCompleted ? "success" : "light");
    upsertDailyLog.mutate({
      isRestDay: false,
      workout: {
        ...dailyLog.workout,
        completed: nextCompleted,
        splitName: activeSplitName,
        completedExercises: buildNextExercises(),
      },
    });
    toast.success(nextCompleted ? "Workout logged!" : "Workout unmarked");
  };

  const handleToggleRestDay = () => {
    const nextRest = !effectiveIsRestDay;
    upsertDailyLog.mutate({
      isRestDay: nextRest,
      workout: {
        ...dailyLog.workout,
        completed: nextRest ? false : dailyLog.workout.completed,
        splitName: nextRest ? "" : activeSplitName,
      },
    });
    toast.success(nextRest ? "Rest Day logged" : "Back to training day");
  };

  const handleSwitchSplitDay = (targetDay: WeeklySplitDay) => {
    upsertDailyLog.mutate({
      isRestDay: targetDay.isRestDay,
      workout: {
        ...dailyLog.workout,
        completed: false,
        splitName: targetDay.isRestDay ? "" : targetDay.splitName,
        completedExercises: targetDay.exercises.map((ex) => ({
          name: ex.name,
          weightKg: ex.lastWeightKg,
          done: false,
        })),
      },
    });
    setSwitchSplitOpen(false);
    toast.success(`Switched to ${targetDay.splitName}`);
  };

  const handleTapStaple = (staple: MealStaple) => {
    triggerHaptic("medium");
    upsertDailyLog.mutate({
      loggedMeals: [
        ...dailyLog.loggedMeals,
        { name: staple.name, calories: null, protein: null },
      ],
    });
    toast.success(`Logged ${staple.name}`);
  };

  const handleRemoveMeal = (idx: number) => {
    upsertDailyLog.mutate({
      loggedMeals: dailyLog.loggedMeals.filter((_, i) => i !== idx),
    });
  };

  const handleAddOtherMeal = (e: React.FormEvent) => {
    e.preventDefault();
    const name = otherMealName.trim();
    if (!name) return;

    const kcal = otherMealKcal.trim() ? Number(otherMealKcal) : null;
    const prot = otherMealProtein.trim() ? Number(otherMealProtein) : null;

    upsertDailyLog.mutate({
      loggedMeals: [
        ...dailyLog.loggedMeals,
        {
          name,
          calories: kcal !== null && !Number.isNaN(kcal) ? kcal : null,
          protein: prot !== null && !Number.isNaN(prot) ? prot : null,
        },
      ],
    });
    setOtherMealName("");
    setOtherMealKcal("");
    setOtherMealProtein("");
    setOtherMealOpen(false);
    toast.success(`Logged ${name}`);
  };

  const handleAddStaple = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newStapleName.trim();
    if (!name) return;
    updatePrefs.mutate({
      mealStaples: [...mealStaples, { name, note: newStapleNote.trim() }],
    });
    setNewStapleName("");
    setNewStapleNote("");
  };

  const handleRemoveStaple = (idx: number) => {
    if (mealStaples.length <= 1) {
      toast.error("Keep at least 1 fuel staple");
      return;
    }
    updatePrefs.mutate({
      mealStaples: mealStaples.filter((_, i) => i !== idx),
    });
  };

  if (!mounted || isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-44 animate-pulse rounded-2xl border border-[#27272A] bg-[#18181B]" />
        <div className="h-60 animate-pulse rounded-2xl border border-[#27272A] bg-[#18181B]" />
        <div className="h-36 animate-pulse rounded-2xl border border-[#27272A] bg-[#18181B]" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* 1. 12-Week Fitness Heatmap */}
      <GymHeatmap heatmap={dailyData?.heatmap ?? {}} />

      {/* 2. Today's Workout Card */}
      <section className="space-y-3.5 rounded-2xl border border-[#27272A] bg-[#18181B] p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              {DAY_NAMES_FULL[dayOfWeek]}
            </p>
            <h2 className="mt-0.5 flex items-center gap-2 text-lg font-bold text-zinc-50">
              {effectiveIsRestDay ? (
                <>
                  <Moon className="h-4 w-4 text-amber-400" />
                  Rest Day
                </>
              ) : (
                <>
                  <Dumbbell className="h-4 w-4 text-amber-400" />
                  {activeSplitName}
                </>
              )}
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSwitchSplitOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#27272A] bg-[#09090B] px-2.5 text-xs font-medium text-zinc-300 active:scale-[0.95]"
            >
              <ArrowLeftRight className="h-3 w-3 text-amber-400" />
              Switch
            </button>
            <button
              type="button"
              onClick={handleToggleRestDay}
              className={cn(
                "inline-flex min-h-[38px] items-center gap-1 rounded-xl border px-2.5 text-xs font-medium active:scale-[0.95]",
                effectiveIsRestDay
                  ? "border-amber-500/50 bg-amber-500/15 text-amber-300"
                  : "border-[#27272A] bg-[#09090B] text-zinc-400"
              )}
            >
              <Moon className="h-3 w-3" />
              Rest
            </button>
          </div>
        </div>

        {!effectiveIsRestDay && (
          <>
            {exercises.length === 0 ? (
              <button
                type="button"
                onClick={() => setSplitEditorOpen(true)}
                className="w-full rounded-xl border border-dashed border-[#27272A] bg-[#09090B]/60 p-4 text-center text-xs text-zinc-400"
              >
                No exercises in this split yet — tap to edit weekly split
              </button>
            ) : (
              <div className="space-y-2">
                {exercises.map((ex) => {
                  const isEditingWeight = editingWeightName === ex.name;
                  return (
                    <div
                      key={ex.name}
                      className="rounded-xl border border-[#27272A] bg-[#09090B] px-2 py-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleExercise(ex.name)}
                          className="flex min-h-[48px] min-w-0 flex-1 items-center gap-2.5 text-left active:scale-[0.98]"
                        >
                          <span
                            className={cn(
                              "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors",
                              ex.done
                                ? "border-amber-500 bg-amber-500 text-zinc-950"
                                : "border-zinc-600 bg-[#18181B]"
                            )}
                          >
                            {ex.done && (
                              <Check className="h-3.5 w-3.5 stroke-[3]" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p
                              className={cn(
                                "truncate text-sm font-medium",
                                ex.done
                                  ? "text-zinc-500 line-through"
                                  : "text-zinc-100"
                              )}
                            >
                              {ex.name}
                            </p>
                            {ex.targetSets && (
                              <p className="font-mono text-[10px] text-zinc-500">
                                {ex.targetSets}
                              </p>
                            )}
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setEditingWeightName((prev) =>
                              prev === ex.name ? null : ex.name
                            )
                          }
                          className={cn(
                            "min-h-[40px] shrink-0 rounded-lg border px-2.5 font-mono text-xs transition-all active:scale-[0.95]",
                            isEditingWeight
                              ? "border-amber-500/50 bg-amber-500/15 text-amber-300"
                              : "border-[#27272A] bg-[#18181B] text-zinc-300"
                          )}
                        >
                          {ex.weightKg !== null && ex.weightKg > 0
                            ? `${ex.weightKg} kg`
                            : "BW"}
                        </button>
                      </div>

                      {isEditingWeight && (
                        <div className="mt-1.5 flex items-center justify-end gap-2 border-t border-[#27272A]/70 pt-2 pb-1">
                          <span className="mr-auto pl-2 font-mono text-[11px] text-zinc-500">
                            Bump template weight
                          </span>
                          <button
                            type="button"
                            onClick={() => handleStepWeight(ex.name, -2.5)}
                            className="flex min-h-[40px] items-center gap-1 rounded-lg border border-[#27272A] bg-[#18181B] px-3 font-mono text-xs text-zinc-200 active:scale-[0.95]"
                          >
                            <Minus className="h-3 w-3" />
                            2.5
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStepWeight(ex.name, 2.5)}
                            className="flex min-h-[40px] items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 font-mono text-xs text-amber-300 active:scale-[0.95]"
                          >
                            <Plus className="h-3 w-3" />
                            2.5
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Feel Pills + Finish Workout */}
            <div className="space-y-2.5 pt-1">
              <div className="grid grid-cols-3 gap-2">
                {WORKOUT_FEELS.map((feel) => (
                  <button
                    key={feel}
                    type="button"
                    onClick={() => handleSelectFeel(feel)}
                    className={cn(
                      "min-h-[42px] rounded-xl border text-xs font-medium capitalize transition-all active:scale-[0.97]",
                      dailyLog.workout.feel === feel
                        ? "border-amber-500/50 bg-amber-500/15 text-amber-300"
                        : "border-[#27272A] bg-[#09090B] text-zinc-400"
                    )}
                  >
                    {feel}
                  </button>
                ))}
              </div>

              <Button
                type="button"
                onClick={handleFinishWorkout}
                className={cn(
                  "min-h-[48px] w-full rounded-xl text-sm font-semibold active:scale-[0.98]",
                  dailyLog.workout.completed
                    ? "border border-amber-500/40 bg-amber-500/20 text-amber-200 hover:bg-amber-500/25"
                    : "bg-amber-500 text-zinc-950 hover:bg-amber-400"
                )}
              >
                {dailyLog.workout.completed
                  ? "Workout Completed ✓"
                  : "Finish Workout"}
              </Button>
            </div>
          </>
        )}

        <button
          type="button"
          onClick={() => setSplitEditorOpen(true)}
          className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#27272A] bg-[#09090B] text-xs font-medium text-zinc-400 hover:text-zinc-200 active:scale-[0.98]"
        >
          <Pencil className="h-3 w-3" />
          Edit Weekly Split
        </button>
      </section>

      {/* 3. One-Tap Fuel Staples */}
      <section className="space-y-3 rounded-2xl border border-[#27272A] bg-[#18181B] p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Utensils className="h-4 w-4 text-amber-400" />
            <h3 className="text-sm font-semibold text-zinc-100">
              One-Tap Fuel
            </h3>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setStaplesEditorOpen(true)}
              aria-label="Edit meal staples"
              className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-200 active:scale-[0.95]"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setOtherMealOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-[#27272A] bg-[#09090B] px-3 text-xs font-medium text-zinc-300 active:scale-[0.95]"
            >
              <Plus className="h-3.5 w-3.5" />
              Other meal
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {mealStaples.map((staple) => (
            <button
              key={staple.name}
              type="button"
              onClick={() => handleTapStaple(staple)}
              className="min-h-[48px] rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 text-left transition-all hover:border-amber-500/40 active:scale-[0.96]"
            >
              <span className="block text-xs font-semibold text-zinc-100">
                + {staple.name}
              </span>
              {staple.note && (
                <span className="block font-mono text-[10px] text-zinc-500">
                  {staple.note}
                </span>
              )}
            </button>
          ))}
        </div>

        {dailyLog.loggedMeals.length > 0 && (
          <div className="space-y-1.5 border-t border-[#27272A] pt-3">
            <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Logged Today ({dailyLog.loggedMeals.length})
            </p>
            <div className="space-y-1.5">
              {dailyLog.loggedMeals.map((meal, idx) => (
                <div
                  key={`${meal.name}-${idx}`}
                  className="flex min-h-[44px] items-center justify-between gap-2 rounded-xl border border-[#27272A] bg-[#09090B] px-3"
                >
                  <div className="min-w-0">
                    <span className="text-xs font-medium text-zinc-200">
                      {meal.name}
                    </span>
                    {(meal.calories || meal.protein) && (
                      <span className="ml-2 font-mono text-[10px] text-zinc-500">
                        {meal.calories ? `${meal.calories} kcal` : ""}
                        {meal.calories && meal.protein ? " · " : ""}
                        {meal.protein ? `${meal.protein}g` : ""}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveMeal(idx)}
                    aria-label={`Remove ${meal.name}`}
                    className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-zinc-500 hover:text-red-400 active:scale-[0.9]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 4. Sparse Body Weight Card */}
      <SparseWeightCard
        bodyWeightKg={dailyLog.bodyWeightKg}
        targetWeightKg={prefs?.targetWeightKg ?? null}
        weightHistory={dailyData?.weightHistory ?? []}
        onUpdateLog={(payload) => upsertDailyLog.mutate(payload)}
      />

      {/* Switch Today's Split Sheet */}
      <BottomSheet
        open={switchSplitOpen}
        onOpenChange={setSwitchSplitOpen}
        title="Switch Today's Split"
        description="Pick any day from your weekly split for today"
      >
        <div className="space-y-2">
          {weeklySplit.map((day) => (
            <button
              key={day.dayOfWeek}
              type="button"
              onClick={() => handleSwitchSplitDay(day)}
              className="flex min-h-[52px] w-full items-center justify-between rounded-xl border border-[#27272A] bg-[#09090B] px-4 text-left transition-transform duration-100 active:scale-[0.98]"
            >
              <div>
                <p className="text-sm font-semibold text-zinc-100">
                  {day.splitName}
                </p>
                <p className="font-mono text-[11px] text-zinc-500">
                  {DAY_NAMES_SHORT[day.dayOfWeek]}
                  {day.exercises.length > 0
                    ? ` · ${day.exercises.length} exercises`
                    : ""}
                </p>
              </div>
              {activeSplitName === day.splitName && !effectiveIsRestDay && (
                <Check className="h-4 w-4 text-amber-400" />
              )}
            </button>
          ))}
        </div>
      </BottomSheet>

      {/* Other Meal Sheet */}
      <BottomSheet
        open={otherMealOpen}
        onOpenChange={setOtherMealOpen}
        title="Log Other Meal"
        description="Only meal name is required"
      >
        <form onSubmit={handleAddOtherMeal} className="space-y-3.5">
          <Input
            autoFocus
            value={otherMealName}
            onChange={(e) => setOtherMealName(e.target.value)}
            placeholder="Meal name (e.g. Chicken Rice Bowl)"
            className="h-12 border-[#27272A] bg-[#09090B] text-sm text-zinc-100 select-text"
          />
          <div className="grid grid-cols-2 gap-2">
            <Input
              type="number"
              inputMode="numeric"
              value={otherMealKcal}
              onChange={(e) => setOtherMealKcal(e.target.value)}
              placeholder="kcal (optional)"
              className="h-11 border-[#27272A] bg-[#09090B] font-mono text-xs text-zinc-100 select-text"
            />
            <Input
              type="number"
              inputMode="numeric"
              value={otherMealProtein}
              onChange={(e) => setOtherMealProtein(e.target.value)}
              placeholder="protein g (optional)"
              className="h-11 border-[#27272A] bg-[#09090B] font-mono text-xs text-zinc-100 select-text"
            />
          </div>
          <Button
            type="submit"
            disabled={!otherMealName.trim()}
            className="min-h-[48px] w-full rounded-xl bg-amber-500 text-sm font-semibold text-zinc-950 hover:bg-amber-400 active:scale-[0.98]"
          >
            Log Meal
          </Button>
        </form>
      </BottomSheet>

      {/* Edit Meal Staples Sheet */}
      <BottomSheet
        open={staplesEditorOpen}
        onOpenChange={setStaplesEditorOpen}
        title="Edit Fuel Staples"
        description="Customize your one-tap meal chips"
      >
        <div className="space-y-4">
          <form onSubmit={handleAddStaple} className="space-y-2">
            <div className="flex gap-2">
              <Input
                value={newStapleName}
                onChange={(e) => setNewStapleName(e.target.value)}
                placeholder="Staple name (e.g. Greek Yogurt)"
                className="h-11 flex-1 border-[#27272A] bg-[#09090B] text-sm text-zinc-100 select-text"
              />
              <Button
                type="submit"
                disabled={!newStapleName.trim()}
                className="h-11 rounded-xl bg-amber-500 px-3.5 text-zinc-950 hover:bg-amber-400"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <Input
              value={newStapleNote}
              onChange={(e) => setNewStapleNote(e.target.value)}
              placeholder="Short note (optional, e.g. 20g protein)"
              className="h-10 border-[#27272A] bg-[#09090B] text-xs text-zinc-100 select-text"
            />
          </form>

          <div className="space-y-2">
            {mealStaples.map((staple, idx) => (
              <div
                key={`${staple.name}-${idx}`}
                className="flex min-h-[48px] items-center justify-between rounded-xl border border-[#27272A] bg-[#09090B] px-3.5"
              >
                <div>
                  <p className="text-sm font-medium text-zinc-100">
                    {staple.name}
                  </p>
                  {staple.note && (
                    <p className="font-mono text-[10px] text-zinc-500">
                      {staple.note}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveStaple(idx)}
                  aria-label={`Remove ${staple.name}`}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-zinc-500 hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </BottomSheet>

      {/* Edit Weekly Split Sheet */}
      <WeeklySplitEditorSheet
        open={splitEditorOpen}
        onOpenChange={setSplitEditorOpen}
        weeklySplit={weeklySplit}
        initialDayOfWeek={dayOfWeek}
        onSaveSplit={(nextSplit) =>
          updatePrefs.mutateAsync({ weeklySplit: nextSplit })
        }
      />
    </div>
  );
}
