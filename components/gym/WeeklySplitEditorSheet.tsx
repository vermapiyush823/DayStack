"use client";

import { useState } from "react";
import { Moon, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  DAY_NAMES_FULL,
  DAY_NAMES_SHORT,
  type SplitExerciseTemplate,
  type WeeklySplitDay,
} from "@/lib/fitness-utils";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface WeeklySplitEditorSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  weeklySplit: WeeklySplitDay[];
  initialDayOfWeek?: number;
  onSaveSplit: (nextSplit: WeeklySplitDay[]) => Promise<unknown> | void;
}

function parseWeightInput(raw: string): number | null {
  const normalized = raw.trim().replace(",", ".").replace(/kg$/i, "").trim();
  if (!normalized) return null;
  const num = Number(normalized);
  if (Number.isNaN(num) || num < 0 || num > 1000) return null;
  return Math.round(num * 100) / 100;
}

function WeeklySplitEditorBody({
  weeklySplit,
  initialDayOfWeek,
  onSaveSplit,
  onClose,
}: {
  weeklySplit: WeeklySplitDay[];
  initialDayOfWeek: number;
  onSaveSplit: (nextSplit: WeeklySplitDay[]) => Promise<unknown> | void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<WeeklySplitDay[]>(() =>
    weeklySplit.map((day) => ({
      ...day,
      exercises: day.exercises.map((ex) => ({ ...ex })),
    }))
  );
  const [selectedDay, setSelectedDay] = useState<number>(initialDayOfWeek);
  const [newExName, setNewExName] = useState("");
  const [newExSets, setNewExSets] = useState("3x10");
  const [newExWeight, setNewExWeight] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const currentDay =
    draft.find((d) => d.dayOfWeek === selectedDay) ?? draft[0];

  const updateCurrentDay = (patch: Partial<WeeklySplitDay>) => {
    setDraft((prev) =>
      prev.map((d) => (d.dayOfWeek === selectedDay ? { ...d, ...patch } : d))
    );
  };

  const buildPendingExercise = (): SplitExerciseTemplate | null => {
    const name = newExName.trim();
    if (!name) return null;
    return {
      name,
      targetSets: newExSets.trim() || "3x10",
      lastWeightKg: parseWeightInput(newExWeight),
    };
  };

  const handleAddExercise = () => {
    const pending = buildPendingExercise();
    if (!pending || !currentDay) return;

    updateCurrentDay({
      isRestDay: false,
      exercises: [...currentDay.exercises, pending],
    });
    setNewExName("");
    setNewExWeight("");
    toast.success(`Added ${pending.name}`);
  };

  const handleRemoveExercise = (idx: number) => {
    if (!currentDay) return;
    updateCurrentDay({
      exercises: currentDay.exercises.filter((_, i) => i !== idx),
    });
  };

  const handleSave = async () => {
    const pending = buildPendingExercise();
    const nextDraft = pending
      ? draft.map((day) =>
          day.dayOfWeek === selectedDay
            ? {
                ...day,
                isRestDay: false,
                exercises: [...day.exercises, pending],
              }
            : day
        )
      : draft;

    const cleaned = nextDraft.map((day) => ({
      ...day,
      splitName:
        day.splitName.trim() || (day.isRestDay ? "Rest Day" : "Workout"),
    }));

    setIsSaving(true);
    try {
      await onSaveSplit(cleaned);
      toast.success("Weekly split updated");
      onClose();
    } catch {
      // Error toast is handled by useUpdateUserPreferences
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleAddExercise();
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-7 gap-1">
        {[1, 2, 3, 4, 5, 6, 0].map((dow) => {
          const day = draft.find((d) => d.dayOfWeek === dow);
          const active = selectedDay === dow;
          return (
            <button
              key={dow}
              type="button"
              onClick={() => setSelectedDay(dow)}
              className={cn(
                "flex min-h-[44px] flex-col items-center justify-center rounded-xl border text-[11px] font-medium transition-all active:scale-[0.95]",
                active
                  ? "border-amber-500/60 bg-amber-500/20 text-amber-300"
                  : "border-[#27272A] bg-[#09090B] text-zinc-400"
              )}
            >
              <span>{DAY_NAMES_SHORT[dow]}</span>
              {day?.isRestDay && (
                <span className="mt-0.5 h-1 w-1 rounded-full bg-zinc-500" />
              )}
            </button>
          );
        })}
      </div>

      {currentDay && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-zinc-200">
              {DAY_NAMES_FULL[currentDay.dayOfWeek]}
            </span>
            <button
              type="button"
              onClick={() =>
                updateCurrentDay({
                  isRestDay: !currentDay.isRestDay,
                  splitName: !currentDay.isRestDay
                    ? "Rest Day"
                    : currentDay.splitName === "Rest Day"
                      ? "Workout"
                      : currentDay.splitName,
                })
              }
              className={cn(
                "flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium active:scale-[0.96]",
                currentDay.isRestDay
                  ? "border-amber-500/50 bg-amber-500/15 text-amber-300"
                  : "border-[#27272A] bg-[#09090B] text-zinc-400"
              )}
            >
              <Moon className="h-3.5 w-3.5" />
              {currentDay.isRestDay ? "Rest Day" : "Training Day"}
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-400">
              Split Name
            </label>
            <Input
              value={currentDay.splitName}
              onChange={(e) => updateCurrentDay({ splitName: e.target.value })}
              placeholder="e.g. Chest + Triceps"
              className="h-11 border-[#27272A] bg-[#09090B] text-sm text-zinc-100 select-text"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-zinc-400">
              Exercises ({currentDay.exercises.length})
            </label>

            {currentDay.exercises.map((ex, idx) => (
              <div
                key={`${ex.name}-${idx}`}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#27272A] bg-[#09090B] px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-zinc-100">
                    {ex.name}
                  </p>
                  <p className="font-mono text-[11px] text-zinc-500">
                    {ex.targetSets}
                    {ex.lastWeightKg !== null ? ` · ${ex.lastWeightKg} kg` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveExercise(idx)}
                  aria-label={`Remove ${ex.name}`}
                  className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-zinc-500 hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}

            <div className="space-y-2 rounded-xl border border-[#27272A]/80 bg-[#09090B]/50 p-3">
              <p className="text-[11px] font-medium text-zinc-400">
                Add Exercise
              </p>
              <Input
                value={newExName}
                onChange={(e) => setNewExName(e.target.value)}
                onKeyDown={handleAddKeyDown}
                placeholder="Exercise name (e.g. Bench Press)"
                className="h-11 border-[#27272A] bg-[#09090B] text-sm text-zinc-100 select-text"
              />
              <div className="flex items-end gap-2">
                <div className="flex-1 space-y-1">
                  <label className="block text-[10px] font-medium text-zinc-500">
                    Sets &amp; Reps
                  </label>
                  <Input
                    value={newExSets}
                    onChange={(e) => setNewExSets(e.target.value)}
                    onKeyDown={handleAddKeyDown}
                    placeholder="3x10"
                    className="h-11 border-[#27272A] bg-[#09090B] font-mono text-xs text-zinc-100 select-text"
                  />
                </div>
                <div className="w-28 space-y-1">
                  <label className="block text-[10px] font-medium text-zinc-500">
                    Weight (optional)
                  </label>
                  <div className="relative flex items-center">
                    <Input
                      type="text"
                      inputMode="decimal"
                      value={newExWeight}
                      onChange={(e) => setNewExWeight(e.target.value)}
                      onKeyDown={handleAddKeyDown}
                      placeholder="0"
                      className="h-11 border-[#27272A] bg-[#09090B] pr-8 font-mono text-xs text-zinc-100 select-text"
                    />
                    <span className="pointer-events-none absolute right-2.5 font-mono text-[11px] text-zinc-500">
                      kg
                    </span>
                  </div>
                </div>
                <Button
                  type="button"
                  onClick={handleAddExercise}
                  disabled={!newExName.trim()}
                  aria-label="Add exercise"
                  className="h-11 shrink-0 rounded-xl bg-amber-500 px-3.5 text-zinc-950 hover:bg-amber-400 active:scale-[0.95]"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Button
        type="button"
        onClick={handleSave}
        disabled={isSaving}
        className="min-h-[48px] w-full rounded-xl bg-amber-500 text-sm font-semibold text-zinc-950 hover:bg-amber-400 active:scale-[0.98]"
      >
        {isSaving ? "Saving..." : "Save Weekly Split"}
      </Button>
    </div>
  );
}

export function WeeklySplitEditorSheet({
  open,
  onOpenChange,
  weeklySplit,
  initialDayOfWeek = 1,
  onSaveSplit,
}: WeeklySplitEditorSheetProps) {
  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Edit Weekly Split"
      description="Customize your 7-day template once"
      fullHeight
    >
      {open && (
        <WeeklySplitEditorBody
          key={`${initialDayOfWeek}-${open}`}
          weeklySplit={weeklySplit}
          initialDayOfWeek={initialDayOfWeek}
          onSaveSplit={onSaveSplit}
          onClose={() => onOpenChange(false)}
        />
      )}
    </BottomSheet>
  );
}
