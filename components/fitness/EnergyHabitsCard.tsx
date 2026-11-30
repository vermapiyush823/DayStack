"use client";

import { useState } from "react";
import { Check, Moon, Pencil, Plus, Trash2, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import type { UpdateDailyLogPayload } from "@/hooks/useDailyLog";
import { useUpdateUserPreferences } from "@/hooks/useUserPreferences";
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

interface EnergyHabitsCardProps {
  energyRating: number | null;
  isRestDay: boolean;
  nonNegotiables: string[];
  completedHabits: string[];
  onUpdateLog: (payload: UpdateDailyLogPayload) => void;
}

export function EnergyHabitsCard({
  energyRating,
  isRestDay,
  nonNegotiables,
  completedHabits,
  onUpdateLog,
}: EnergyHabitsCardProps) {
  const updatePreferences = useUpdateUserPreferences();

  const [editOpen, setEditOpen] = useState(false);
  const [habitsDraft, setHabitsDraft] = useState<string[]>(nonNegotiables);
  const [newHabitInput, setNewHabitInput] = useState("");

  const handleOpenEdit = (nextOpen: boolean) => {
    if (nextOpen) {
      setHabitsDraft(nonNegotiables);
      setNewHabitInput("");
    }
    setEditOpen(nextOpen);
  };

  const handleSetEnergy = (rating: number) => {
    onUpdateLog({
      energyRating: energyRating === rating ? null : rating,
    });
  };

  const handleToggleRestDay = () => {
    onUpdateLog({ isRestDay: !isRestDay });
  };

  const handleToggleHabit = (habit: string) => {
    const exists = completedHabits.includes(habit);
    const nextHabits = exists
      ? completedHabits.filter((h) => h !== habit)
      : [...completedHabits, habit];
    onUpdateLog({ completedHabits: nextHabits });
  };

  const handleAddHabitDraft = () => {
    const trimmed = newHabitInput.trim();
    if (!trimmed) return;
    if (habitsDraft.some((h) => h.toLowerCase() === trimmed.toLowerCase())) {
      setNewHabitInput("");
      return;
    }
    setHabitsDraft([...habitsDraft, trimmed]);
    setNewHabitInput("");
  };

  const handleSaveHabits = () => {
    const cleaned = habitsDraft.map((h) => h.trim()).filter(Boolean);
    if (cleaned.length === 0) return;
    updatePreferences.mutate({ nonNegotiables: cleaned });
    setEditOpen(false);
  };

  return (
    <Card className="border border-[#27272A] bg-[#18181B] ring-0">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium text-zinc-100">
            <Zap className="h-4 w-4 text-[var(--pillar-fitness)]" />
            <span>Energy &amp; Non-Negotiables</span>
          </CardTitle>

          <div className="flex items-center gap-1.5">
            {energyRating !== null && (
              <span className="font-mono text-xs text-amber-300">
                {energyRating}/5
              </span>
            )}

            <button
              type="button"
              onClick={handleToggleRestDay}
              aria-pressed={isRestDay}
              className={cn(
                "inline-flex min-h-[44px] lg:min-h-0 lg:h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition-colors",
                isRestDay
                  ? "border-amber-500/50 bg-amber-500/20 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.18)]"
                  : "border-[#27272A] bg-[#09090B] text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
              )}
            >
              <Moon className="h-3 w-3" />
              <span>Rest Day</span>
            </button>

            <Popover open={editOpen} onOpenChange={handleOpenEdit}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="Edit daily habits"
                  title="Edit daily habits"
                  className="inline-flex min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 lg:h-7 lg:w-7 items-center justify-center rounded-md border border-[#27272A] bg-[#09090B] text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-100"
                >
                  <Pencil className="h-3 w-3" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                className="w-72 border border-[#27272A] bg-[#18181B] p-3 text-zinc-100"
              >
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-zinc-100">
                    Customize Daily Habits
                  </p>

                  <div className="max-h-48 space-y-1.5 overflow-y-auto">
                    {habitsDraft.map((habit, idx) => (
                      <div key={idx} className="flex items-center gap-1.5">
                        <Input
                          value={habit}
                          onChange={(e) => {
                            const val = e.target.value;
                            setHabitsDraft((prev) =>
                              prev.map((item, i) => (i === idx ? val : item))
                            );
                          }}
                          className="h-8 flex-1 border-[#27272A] bg-[#09090B] text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setHabitsDraft((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          disabled={habitsDraft.length <= 1}
                          aria-label="Remove habit"
                          className="flex h-8 w-8 items-center justify-center rounded text-zinc-500 hover:bg-rose-500/10 hover:text-rose-400 disabled:opacity-30"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Input
                      value={newHabitInput}
                      onChange={(e) => setNewHabitInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddHabitDraft();
                        }
                      }}
                      placeholder="Add habit..."
                      className="h-8 flex-1 border-[#27272A] bg-[#09090B] text-xs"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAddHabitDraft}
                      className="h-8 border-[#27272A] bg-[#09090B] px-2 text-zinc-200 hover:bg-zinc-800"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    onClick={handleSaveHabits}
                    className="w-full bg-amber-500 text-xs font-medium text-zinc-950 hover:bg-amber-400"
                  >
                    Save Habits
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>
        <CardDescription className="text-xs text-zinc-400">
          {isRestDay
            ? "Intentional recovery day active — hydration & habits still count"
            : "Morning energy check-in and one-tap daily habits"}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3.5">
        {/* 1-5 Energy Selector */}
        <div className="grid grid-cols-5 gap-1.5">
          {[1, 2, 3, 4, 5].map((rating) => {
            const active = energyRating === rating;
            return (
              <button
                key={rating}
                type="button"
                onClick={() => handleSetEnergy(rating)}
                className={cn(
                  "min-h-[44px] rounded-lg border font-mono text-xs font-semibold transition-colors",
                  active
                    ? "border-amber-500/60 bg-amber-500/20 text-amber-200"
                    : "border-[#27272A] bg-[#09090B]/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                )}
              >
                {rating}
              </button>
            );
          })}
        </div>

        {/* Non-Negotiables Pills */}
        <div className="grid grid-cols-2 gap-2">
          {nonNegotiables.map((habit) => {
            const done = completedHabits.includes(habit);
            return (
              <button
                key={habit}
                type="button"
                onClick={() => handleToggleHabit(habit)}
                className={cn(
                  "flex min-h-[44px] items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors",
                  done
                    ? "border-amber-500/50 bg-amber-500/15 text-amber-200"
                    : "border-[#27272A] bg-[#09090B]/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                )}
              >
                <span
                  className={cn(
                    "flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                    done
                      ? "border-amber-400 bg-amber-400 text-zinc-950"
                      : "border-zinc-600"
                  )}
                >
                  {done && <Check className="h-3 w-3" />}
                </span>
                <span className="truncate">{habit}</span>
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
