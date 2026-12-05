"use client";

import { useState } from "react";
import { Check, Minus, Moon, Plus } from "lucide-react";
import { triggerHaptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import {
  WORKOUT_FEELS,
  type WeeklySplitDay,
  type WorkoutFeel,
} from "@/lib/fitness-utils";
import type {
  CompletedExerciseDTO,
  DailyLogDTO,
  UpdateDailyLogPayload,
} from "@/hooks/useDailyLog";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";

interface WorkoutSessionSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dailyLog: DailyLogDTO;
  scheduledDay: WeeklySplitDay;
  allSplits: WeeklySplitDay[];
  onUpdateLog: (payload: UpdateDailyLogPayload) => void;
  onBumpTemplateWeight: (
    dayOfWeek: number,
    exerciseName: string,
    nextWeightKg: number
  ) => void;
}

export function resolveActiveWorkoutExercises(
  dailyLog: DailyLogDTO,
  activeSplit: WeeklySplitDay | undefined
): Array<{
  name: string;
  targetSets: string;
  weightKg: number | null;
  done: boolean;
}> {
  const loggedMap = new Map<string, CompletedExerciseDTO>(
    (dailyLog.workout.completedExercises ?? []).map((ex) => [
      ex.name.toLowerCase(),
      ex,
    ])
  );

  const templateExercises = activeSplit?.exercises ?? [];
  if (templateExercises.length > 0) {
    return templateExercises.map((ex) => {
      const logged = loggedMap.get(ex.name.toLowerCase());
      return {
        name: ex.name,
        targetSets: ex.targetSets || "3x10",
        weightKg:
          logged?.weightKg !== undefined && logged.weightKg !== null
            ? logged.weightKg
            : ex.lastWeightKg,
        done: Boolean(logged?.done),
      };
    });
  }

  return (dailyLog.workout.completedExercises ?? []).map((ex) => ({
    name: ex.name,
    targetSets: "",
    weightKg: ex.weightKg ?? null,
    done: ex.done,
  }));
}

export function WorkoutSessionSheet({
  open,
  onOpenChange,
  dailyLog,
  scheduledDay,
  allSplits,
  onUpdateLog,
  onBumpTemplateWeight,
}: WorkoutSessionSheetProps) {
  const [editingWeightName, setEditingWeightName] = useState<string | null>(
    null
  );

  const activeSplitName =
    dailyLog.workout.splitName?.trim() || scheduledDay.splitName;
  const hasSplitOverride =
    Boolean(dailyLog.workout.splitName?.trim()) &&
    dailyLog.workout.splitName.trim().toLowerCase() !==
      scheduledDay.splitName.toLowerCase();
  const matchedSplit = hasSplitOverride
    ? (allSplits.find(
        (s) => s.splitName.toLowerCase() === activeSplitName.toLowerCase()
      ) ?? scheduledDay)
    : scheduledDay;

  const isRest = dailyLog.isRestDay || (scheduledDay.isRestDay && !dailyLog.workout.splitName);
  const exercises = resolveActiveWorkoutExercises(dailyLog, matchedSplit);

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
    const target = exercises.find((e) => e.name === name);
    if (!target) return;
    triggerHaptic(target.done ? "light" : "medium");
    onUpdateLog({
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
    const target = exercises.find((e) => e.name === name);
    const current = target?.weightKg ?? 0;
    const nextWeight = Math.max(0, Math.round((current + delta) * 10) / 10);

    onUpdateLog({
      isRestDay: false,
      workout: {
        ...dailyLog.workout,
        splitName: activeSplitName,
        completedExercises: buildNextExercises(name, { weightKg: nextWeight }),
      },
    });

    onBumpTemplateWeight(matchedSplit.dayOfWeek, name, nextWeight);
  };

  const handleSelectFeel = (feel: WorkoutFeel) => {
    const nextFeel = dailyLog.workout.feel === feel ? null : feel;
    onUpdateLog({
      workout: {
        ...dailyLog.workout,
        splitName: activeSplitName,
        feel: nextFeel,
        completedExercises: buildNextExercises(),
      },
    });
  };

  const handleToggleComplete = () => {
    const nextCompleted = !dailyLog.workout.completed;
    triggerHaptic(nextCompleted ? "success" : "light");
    onUpdateLog({
      isRestDay: false,
      workout: {
        ...dailyLog.workout,
        completed: nextCompleted,
        splitName: activeSplitName,
        completedExercises: buildNextExercises(),
      },
    });
    if (nextCompleted) {
      onOpenChange(false);
    }
  };

  const handleToggleRestDay = () => {
    const nextRest = !dailyLog.isRestDay;
    onUpdateLog({
      isRestDay: nextRest,
      workout: {
        ...dailyLog.workout,
        completed: nextRest ? false : dailyLog.workout.completed,
      },
    });
    if (nextRest) {
      onOpenChange(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={isRest ? "Rest Day" : activeSplitName}
      description="Tap exercises to check off or bump working weights"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleToggleRestDay}
            className={cn(
              "flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 text-xs font-medium transition-all active:scale-[0.97]",
              dailyLog.isRestDay
                ? "border-amber-500/50 bg-amber-500/15 text-amber-300"
                : "border-[#27272A] bg-[#09090B] text-zinc-400"
            )}
          >
            <Moon className="h-3.5 w-3.5" />
            {dailyLog.isRestDay ? "Rest Day Active" : "Mark Rest Day"}
          </button>

          <div className="flex items-center gap-1.5">
            {WORKOUT_FEELS.map((feel) => (
              <button
                key={feel}
                type="button"
                onClick={() => handleSelectFeel(feel)}
                className={cn(
                  "min-h-[40px] rounded-xl border px-3 text-xs font-medium capitalize transition-all active:scale-[0.97]",
                  dailyLog.workout.feel === feel
                    ? "border-amber-500/50 bg-amber-500/15 text-amber-300"
                    : "border-[#27272A] bg-[#09090B] text-zinc-400"
                )}
              >
                {feel}
              </button>
            ))}
          </div>
        </div>

        {exercises.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#27272A] bg-[#09090B]/60 p-6 text-center text-xs text-zinc-500">
            No exercises configured for this split. Edit your weekly split on
            the Gym tab to pre-load exercises.
          </div>
        ) : (
          <div className="space-y-2">
            {exercises.map((ex) => {
              const isEditingWeight = editingWeightName === ex.name;
              return (
                <div
                  key={ex.name}
                  className="rounded-xl border border-[#27272A] bg-[#09090B] p-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleExercise(ex.name)}
                      className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 text-left transition-transform duration-100 active:scale-[0.98]"
                    >
                      <span
                        className={cn(
                          "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors",
                          ex.done
                            ? "border-amber-500 bg-amber-500 text-zinc-950"
                            : "border-zinc-700 bg-zinc-900"
                        )}
                      >
                        {ex.done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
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
                          <p className="font-mono text-[11px] text-zinc-500">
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
                        : "BW / 0 kg"}
                    </button>
                  </div>

                  {isEditingWeight && (
                    <div className="mt-2 flex items-center justify-end gap-2 border-t border-[#27272A]/80 pt-2">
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

        <Button
          type="button"
          onClick={handleToggleComplete}
          className={cn(
            "min-h-[48px] w-full rounded-xl text-sm font-semibold active:scale-[0.98]",
            dailyLog.workout.completed
              ? "border border-amber-500/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/20"
              : "bg-amber-500 text-zinc-950 hover:bg-amber-400"
          )}
        >
          {dailyLog.workout.completed ? "Workout Completed ✓" : "Finish Workout"}
        </Button>
      </div>
    </BottomSheet>
  );
}
