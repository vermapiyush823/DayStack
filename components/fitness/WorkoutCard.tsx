"use client";

import { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  PreviousWorkout,
  UpdateDailyLogPayload,
  WorkoutExerciseDTO,
  WorkoutLogDTO,
} from "@/hooks/useDailyLog";
import { useUpdateUserPreferences } from "@/hooks/useUserPreferences";
import {
  isWorkoutLogged,
  type WorkoutFeel,
} from "@/lib/fitness-utils";
import type { ContextMode } from "@/models/User";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface WorkoutCardProps {
  contextMode: ContextMode;
  workout: WorkoutLogDTO;
  workoutSplits: string[];
  nonNegotiables: string[];
  completedHabits: string[];
  previousWorkout: PreviousWorkout | null;
  onSplitChange: (splitName: string | null) => void;
  onUpdateLog: (payload: UpdateDailyLogPayload) => void;
}

const FEEL_OPTIONS: { value: WorkoutFeel; label: string }[] = [
  { value: "strong", label: "Strong" },
  { value: "normal", label: "Normal" },
  { value: "low", label: "Low" },
];

function formatPreviousBest(
  exerciseName: string,
  previousWorkout: PreviousWorkout | null
): string | null {
  if (!previousWorkout || !exerciseName.trim()) return null;
  const normalized = exerciseName.trim().toLowerCase();
  const match = previousWorkout.exercises.find(
    (ex) => ex.name.trim().toLowerCase() === normalized
  );
  if (!match || match.sets.length === 0) return null;

  const first = match.sets[0];
  const allUniform = match.sets.every(
    (s) => s.reps === first.reps && s.weightKg === first.weightKg
  );
  if (allUniform && first.reps !== null && first.weightKg !== null) {
    return `Prev: ${match.sets.length}×${first.reps} @ ${first.weightKg}kg`;
  }

  const best = match.sets.reduce((top, curr) => {
    const topScore = (top.weightKg ?? 0) * 1000 + (top.reps ?? 0);
    const currScore = (curr.weightKg ?? 0) * 1000 + (curr.reps ?? 0);
    return currScore > topScore ? curr : top;
  }, first);

  const repsLabel = best.reps !== null ? `${best.reps}` : "?";
  const weightLabel = best.weightKg !== null ? `${best.weightKg}kg` : "BW";
  return `Prev: ${match.sets.length} sets · best ${repsLabel} @ ${weightLabel}`;
}

export function WorkoutCard({
  contextMode,
  workout,
  workoutSplits,
  nonNegotiables,
  completedHabits,
  previousWorkout,
  onSplitChange,
  onUpdateLog,
}: WorkoutCardProps) {
  const updatePreferences = useUpdateUserPreferences();

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [addSplitOpen, setAddSplitOpen] = useState(false);
  const [newSplitName, setNewSplitName] = useState("");
  const [noteDraft, setNoteDraft] = useState<string | null>(null);
  const [exercisesDraft, setExercisesDraft] = useState<
    WorkoutExerciseDTO[] | null
  >(null);

  const currentSplit = workout.splitName ?? "";
  const currentFeel = workout.feel ?? null;
  const displayedNote = noteDraft ?? workout.note ?? "";
  const activeExercises = exercisesDraft ?? workout.exercises ?? [];
  const logged = isWorkoutLogged(workout);

  const buildAutoCheckedHabits = (): string[] | undefined => {
    const workoutHabit = nonNegotiables.find(
      (h) => h.trim().toLowerCase() === "workout"
    );
    if (workoutHabit && !completedHabits.includes(workoutHabit)) {
      return [...completedHabits, workoutHabit];
    }
    return undefined;
  };

  const handleSelectSplit = (split: string) => {
    onSplitChange(split);
    const autoHabits = buildAutoCheckedHabits();
    onUpdateLog({
      workout: {
        logged: true,
        splitName: split,
        feel: currentFeel,
        note: displayedNote.trim(),
        exercises: activeExercises,
      },
      ...(autoHabits ? { completedHabits: autoHabits } : {}),
    });
  };

  const handleSelectFeel = (feel: WorkoutFeel) => {
    const nextFeel = currentFeel === feel ? null : feel;
    onUpdateLog({
      workout: {
        logged: logged || Boolean(currentSplit),
        splitName: currentSplit,
        feel: nextFeel,
        note: displayedNote.trim(),
        exercises: activeExercises,
      },
    });
  };

  const handleSaveNote = () => {
    if (noteDraft === null) return;
    const trimmed = noteDraft.trim();
    setNoteDraft(null);
    if (trimmed === (workout.note ?? "")) return;
    onUpdateLog({
      workout: {
        logged: logged || Boolean(currentSplit) || Boolean(trimmed),
        splitName: currentSplit,
        feel: currentFeel,
        note: trimmed,
        exercises: activeExercises,
      },
    });
  };

  const handleClearWorkout = () => {
    onSplitChange(null);
    setNoteDraft(null);
    setExercisesDraft(null);
    onUpdateLog({
      workout: {
        logged: false,
        splitName: "",
        feel: null,
        note: "",
        exercises: [],
      },
    });
  };

  const handleAddCustomSplit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSplitName.trim();
    if (!trimmed) return;
    if (!workoutSplits.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      updatePreferences.mutate({
        workoutSplits: [...workoutSplits, trimmed],
      });
    }
    setNewSplitName("");
    setAddSplitOpen(false);
    handleSelectSplit(trimmed);
  };

  const handleAddExercise = () => {
    setExercisesDraft([
      ...activeExercises,
      { name: "", sets: [{ reps: null, weightKg: null }] },
    ]);
  };

  const handleSaveExercises = () => {
    const cleanedExercises = activeExercises
      .filter((ex) => ex.name.trim().length > 0)
      .map((ex) => ({
        name: ex.name.trim(),
        sets: ex.sets.map((s) => ({
          reps:
            s.reps === null || s.reps === undefined
              ? null
              : Math.max(0, Math.round(Number(s.reps))),
          weightKg:
            s.weightKg === null || s.weightKg === undefined
              ? null
              : Math.max(0, Number(s.weightKg)),
        })),
      }));

    const autoHabits =
      cleanedExercises.length > 0 || currentSplit
        ? buildAutoCheckedHabits()
        : undefined;

    onUpdateLog({
      workout: {
        logged: logged || Boolean(currentSplit) || cleanedExercises.length > 0,
        splitName: currentSplit,
        feel: currentFeel,
        note: displayedNote.trim(),
        exercises: cleanedExercises,
      },
      ...(autoHabits ? { completedHabits: autoHabits } : {}),
    });
    setExercisesDraft(null);
  };

  if (contextMode === "rest" && !logged) {
    return (
      <Card className="border border-[#27272A] bg-[#18181B] ring-0">
        <CardContent className="flex items-center justify-between gap-3 py-4">
          <div className="flex items-center gap-2.5">
            <Dumbbell className="h-4 w-4 text-zinc-400" />
            <div>
              <p className="text-sm font-medium text-zinc-100">Recovery Day</p>
              <p className="text-xs text-zinc-500">
                Workout logger paused — focus on nutrition, hydration &amp;
                sleep.
              </p>
            </div>
          </div>
          <Badge
            variant="outline"
            className="border-amber-500/30 bg-amber-500/10 font-mono text-[11px] text-amber-300"
          >
            Rest Mode
          </Badge>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border border-[#27272A] bg-[#18181B] ring-0">
      <CardHeader className="pb-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-zinc-100">
              <Dumbbell className="h-4 w-4 text-[var(--pillar-fitness)]" />
              <span>Quick Workout Log</span>
              {logged && (
                <Badge
                  variant="outline"
                  className="border-emerald-500/40 bg-emerald-500/15 font-mono text-[10px] text-emerald-300"
                >
                  <Check className="mr-1 h-2.5 w-2.5" />
                  {currentSplit || "Logged"}
                  {currentFeel
                    ? ` · ${FEEL_OPTIONS.find((f) => f.value === currentFeel)?.label}`
                    : ""}
                </Badge>
              )}
            </CardTitle>
            <CardDescription className="text-xs text-zinc-400">
              Tap a split to check in instantly — exercises &amp; weights are
              optional
            </CardDescription>
          </div>

          {logged && (
            <button
              type="button"
              onClick={handleClearWorkout}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-md border border-[#27272A] bg-[#09090B] px-2 text-[11px] text-zinc-400 hover:border-rose-500/40 hover:text-rose-300"
            >
              <X className="h-3 w-3" />
              Clear
            </button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* One-Tap Split Pills + Custom Split Popover */}
        <div className="flex flex-wrap items-center gap-1.5">
          {workoutSplits.map((split) => {
            const active =
              currentSplit.trim().toLowerCase() === split.trim().toLowerCase();
            return (
              <button
                key={split}
                type="button"
                onClick={() => handleSelectSplit(split)}
                className={cn(
                  "min-h-[44px] lg:min-h-0 lg:h-8 rounded-lg border px-3 text-xs font-medium transition-colors",
                  active
                    ? "border-amber-500/60 bg-amber-500/20 text-amber-200"
                    : "border-[#27272A] bg-[#09090B]/80 text-zinc-300 hover:border-zinc-700 hover:text-zinc-100"
                )}
              >
                {split}
              </button>
            );
          })}

          <Popover open={addSplitOpen} onOpenChange={setAddSplitOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label="Add custom split"
                title="Add custom split"
                className="inline-flex min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 lg:h-8 lg:w-8 items-center justify-center rounded-lg border border-dashed border-[#27272A] bg-[#09090B]/60 text-zinc-400 hover:border-amber-500/40 hover:text-amber-300"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="start"
              className="w-56 border border-[#27272A] bg-[#18181B] p-2.5 text-zinc-100"
            >
              <form onSubmit={handleAddCustomSplit} className="flex gap-1.5">
                <Input
                  value={newSplitName}
                  onChange={(e) => setNewSplitName(e.target.value)}
                  placeholder="e.g., Full Body"
                  className="h-8 flex-1 border-[#27272A] bg-[#09090B] text-xs"
                />
                <Button
                  type="submit"
                  size="sm"
                  className="h-8 bg-amber-500 px-2.5 text-xs font-medium text-zinc-950 hover:bg-amber-400"
                >
                  Add
                </Button>
              </form>
            </PopoverContent>
          </Popover>
        </div>

        {/* Feel Pills + 1-line Note (revealed once a split is selected or workout is logged) */}
        {(logged || Boolean(currentSplit)) && (
          <div className="space-y-2 rounded-lg border border-[#27272A] bg-[#09090B]/50 p-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Session Feel
              </span>
              <div className="flex items-center gap-1">
                {FEEL_OPTIONS.map((opt) => {
                  const active = currentFeel === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSelectFeel(opt.value)}
                      className={cn(
                        "min-h-[36px] lg:min-h-0 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors",
                        active
                          ? "border-amber-500/50 bg-amber-500/20 text-amber-200"
                          : "border-[#27272A] bg-[#18181B] text-zinc-400 hover:text-zinc-200"
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <Input
                value={displayedNote}
                onChange={(e) => setNoteDraft(e.target.value)}
                onBlur={handleSaveNote}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    e.currentTarget.blur();
                  }
                }}
                placeholder="Optional 1-line note (e.g., Hit PR on incline DB)..."
                className="h-9 lg:h-8 flex-1 border-[#27272A] bg-[#18181B] text-xs text-zinc-100"
              />
            </div>
          </div>
        )}

        {/* Collapsed Optional Detailed Sets Accordion */}
        <div className="border-t border-[#27272A] pt-2">
          <button
            type="button"
            onClick={() => setDetailsOpen((prev) => !prev)}
            className="flex min-h-[44px] lg:min-h-0 w-full items-center justify-between py-1 text-left text-xs font-medium text-zinc-400 hover:text-zinc-200"
          >
            <span>
              + Log Exercises &amp; Weights (Optional)
              {activeExercises.length > 0
                ? ` · ${activeExercises.length} exercise${activeExercises.length === 1 ? "" : "s"}`
                : ""}
            </span>
            {detailsOpen ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          {detailsOpen && (
            <div className="mt-2.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                {previousWorkout ? (
                  <p className="font-mono text-[11px] text-zinc-500">
                    Comparing against {previousWorkout.splitName} on{" "}
                    {previousWorkout.date}
                  </p>
                ) : (
                  <span className="text-[11px] text-zinc-500">
                    Reps &amp; weight are optional
                  </span>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddExercise}
                  className="min-h-[40px] lg:min-h-0 lg:h-7 shrink-0 border-[#27272A] bg-[#09090B] text-xs text-zinc-200 hover:bg-zinc-800"
                >
                  <Plus className="mr-1 h-3 w-3 text-amber-400" />
                  Exercise
                </Button>
              </div>

              <div className="space-y-2">
                {activeExercises.map((exercise, exIdx) => {
                  const prevText = formatPreviousBest(
                    exercise.name,
                    previousWorkout
                  );

                  return (
                    <div
                      key={exIdx}
                      className="space-y-2 rounded-lg border border-[#27272A] bg-[#09090B]/70 p-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <Input
                          value={exercise.name}
                          onChange={(e) => {
                            const next = activeExercises.map((ex, i) =>
                              i === exIdx ? { ...ex, name: e.target.value } : ex
                            );
                            setExercisesDraft(next);
                          }}
                          placeholder="Exercise (e.g., Bench Press)"
                          className="h-9 lg:h-8 flex-1 border-[#27272A] bg-[#18181B] text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setExercisesDraft(
                              activeExercises.filter((_, i) => i !== exIdx)
                            )
                          }
                          aria-label="Remove exercise"
                          className="flex min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 lg:h-7 lg:w-7 items-center justify-center text-zinc-500 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {prevText && (
                        <p className="font-mono text-[11px] text-amber-300/80">
                          {prevText}
                        </p>
                      )}

                      <div className="space-y-1.5">
                        {exercise.sets.map((set, setIdx) => (
                          <div
                            key={setIdx}
                            className="flex items-center gap-1.5 text-xs"
                          >
                            <span className="w-8 font-mono text-[11px] text-zinc-500">
                              S{setIdx + 1}
                            </span>
                            <Input
                              type="number"
                              min={0}
                              value={set.reps ?? ""}
                              placeholder="reps"
                              onChange={(e) => {
                                const raw = e.target.value.trim();
                                const reps =
                                  raw === "" ? null : Math.max(0, Number(raw));
                                const next = activeExercises.map((ex, i) =>
                                  i === exIdx
                                    ? {
                                        ...ex,
                                        sets: ex.sets.map((s, si) =>
                                          si === setIdx ? { ...s, reps } : s
                                        ),
                                      }
                                    : ex
                                );
                                setExercisesDraft(next);
                              }}
                              aria-label="Reps"
                              className="h-8 w-16 border-[#27272A] bg-[#18181B] font-mono text-xs"
                            />
                            <span className="font-mono text-[11px] text-zinc-500">
                              ×
                            </span>
                            <Input
                              type="number"
                              step="0.5"
                              min={0}
                              value={set.weightKg ?? ""}
                              placeholder="kg"
                              onChange={(e) => {
                                const raw = e.target.value.trim();
                                const weightKg =
                                  raw === "" ? null : Math.max(0, Number(raw));
                                const next = activeExercises.map((ex, i) =>
                                  i === exIdx
                                    ? {
                                        ...ex,
                                        sets: ex.sets.map((s, si) =>
                                          si === setIdx
                                            ? { ...s, weightKg }
                                            : s
                                        ),
                                      }
                                    : ex
                                );
                                setExercisesDraft(next);
                              }}
                              aria-label="Weight in kg"
                              className="h-8 w-20 border-[#27272A] bg-[#18181B] font-mono text-xs"
                            />
                            <span className="font-mono text-[11px] text-zinc-500">
                              kg
                            </span>
                          </div>
                        ))}

                        <Button
                          type="button"
                          variant="ghost"
                          size="xs"
                          onClick={() => {
                            const lastSet = exercise.sets[
                              exercise.sets.length - 1
                            ] ?? { reps: null, weightKg: null };
                            const next = activeExercises.map((ex, i) =>
                              i === exIdx
                                ? { ...ex, sets: [...ex.sets, { ...lastSet }] }
                                : ex
                            );
                            setExercisesDraft(next);
                          }}
                          className="text-[11px] text-zinc-400 hover:text-zinc-100"
                        >
                          + Add Set
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {activeExercises.length > 0 && (
                <Button
                  type="button"
                  size="sm"
                  onClick={handleSaveExercises}
                  className="min-h-[44px] lg:min-h-0 w-full bg-amber-500 text-xs font-medium text-zinc-950 hover:bg-amber-400"
                >
                  Save Exercises
                </Button>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
