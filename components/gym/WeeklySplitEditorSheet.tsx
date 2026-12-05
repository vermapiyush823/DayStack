"use client";

import { useState } from "react";
import { Moon, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  DAY_NAMES_FULL,
  DAY_NAMES_SHORT,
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
  onSaveSplit: (nextSplit: WeeklySplitDay[]) => void;
}

function WeeklySplitEditorBody({
  weeklySplit,
  initialDayOfWeek,
  onSaveSplit,
  onClose,
}: {
  weeklySplit: WeeklySplitDay[];
  initialDayOfWeek: number;
  onSaveSplit: (nextSplit: WeeklySplitDay[]) => void;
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

  const currentDay =
    draft.find((d) => d.dayOfWeek === selectedDay) ?? draft[0];

  const updateCurrentDay = (patch: Partial<WeeklySplitDay>) => {
    setDraft((prev) =>
      prev.map((d) => (d.dayOfWeek === selectedDay ? { ...d, ...patch } : d))
    );
  };

  const handleAddExercise = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newExName.trim();
    if (!name || !currentDay) return;

    const weightVal = newExWeight.trim() ? Number(newExWeight) : null;
    updateCurrentDay({
      isRestDay: false,
      exercises: [
        ...currentDay.exercises,
        {
          name,
          targetSets: newExSets.trim() || "3x10",
          lastWeightKg:
            weightVal !== null && !Number.isNaN(weightVal) ? weightVal : null,
        },
      ],
    });
    setNewExName("");
    setNewExWeight("");
  };

  const handleRemoveExercise = (idx: number) => {
    if (!currentDay) return;
    updateCurrentDay({
      exercises: currentDay.exercises.filter((_, i) => i !== idx),
    });
  };

  const handleSave = () => {
    const cleaned = draft.map((day) => ({
      ...day,
      splitName:
        day.splitName.trim() || (day.isRestDay ? "Rest Day" : "Workout"),
    }));
    onSaveSplit(cleaned);
    toast.success("Weekly split updated");
    onClose();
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

            <form onSubmit={handleAddExercise} className="space-y-2 pt-1">
              <Input
                value={newExName}
                onChange={(e) => setNewExName(e.target.value)}
                placeholder="Exercise name (e.g. Bench Press)"
                className="h-11 border-[#27272A] bg-[#09090B] text-sm text-zinc-100 select-text"
              />
              <div className="flex gap-2">
                <Input
                  value={newExSets}
                  onChange={(e) => setNewExSets(e.target.value)}
                  placeholder="3x10"
                  className="h-11 flex-1 border-[#27272A] bg-[#09090B] font-mono text-xs text-zinc-100 select-text"
                />
                <Input
                  type="number"
                  step="0.5"
                  inputMode="decimal"
                  value={newExWeight}
                  onChange={(e) => setNewExWeight(e.target.value)}
                  placeholder="kg"
                  className="h-11 w-24 border-[#27272A] bg-[#09090B] font-mono text-xs text-zinc-100 select-text"
                />
                <Button
                  type="submit"
                  disabled={!newExName.trim()}
                  className="h-11 rounded-xl bg-amber-500 px-3.5 text-zinc-950 hover:bg-amber-400"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Button
        type="button"
        onClick={handleSave}
        className="min-h-[48px] w-full rounded-xl bg-amber-500 text-sm font-semibold text-zinc-950 hover:bg-amber-400 active:scale-[0.98]"
      >
        Save Weekly Split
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
