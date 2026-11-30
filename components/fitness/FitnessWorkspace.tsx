"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Moon } from "lucide-react";
import { useDayStackShell } from "@/components/shell/AppShell";
import {
  useDailyLog,
  useMealPresets,
  useUpsertDailyLog,
} from "@/hooks/useDailyLog";
import { useUserPreferences } from "@/hooks/useUserPreferences";
import {
  DEFAULT_NON_NEGOTIABLES,
  DEFAULT_WORKOUT_SPLITS,
} from "@/lib/fitness-utils";
import { Badge } from "@/components/ui/badge";
import { BodyWeightCard } from "./BodyWeightCard";
import { EnergyHabitsCard } from "./EnergyHabitsCard";
import { FitnessHeatmap } from "./FitnessHeatmap";
import { NutritionCard } from "./NutritionCard";
import { WorkoutCard } from "./WorkoutCard";

export function FitnessWorkspace() {
  const localToday = format(new Date(), "yyyy-MM-dd");
  const { contextMode } = useDayStackShell();
  const { data: preferences } = useUserPreferences();

  const [splitDraft, setSplitDraft] = useState<string | null>(null);
  const { data: logData } = useDailyLog(localToday, splitDraft ?? undefined);
  const { data: presetsData } = useMealPresets();

  const upsertLog = useUpsertDailyLog(localToday);

  const dailyLog = logData?.log;
  const weightHistory = logData?.weightHistory ?? [];
  const previousWorkout = logData?.previousWorkout ?? null;
  const heatmap = logData?.heatmap ?? {};
  const presets = presetsData?.presets ?? [];

  const nonNegotiables =
    preferences?.nonNegotiables && preferences.nonNegotiables.length > 0
      ? preferences.nonNegotiables
      : [...DEFAULT_NON_NEGOTIABLES];
  const workoutSplits =
    preferences?.workoutSplits && preferences.workoutSplits.length > 0
      ? preferences.workoutSplits
      : [...DEFAULT_WORKOUT_SPLITS];
  const showMacroBars = preferences?.showMacroBars ?? true;
  const calorieTarget = preferences?.dailyCalorieTarget ?? 2400;
  const proteinTarget = preferences?.dailyProteinTarget ?? 160;
  const targetWeightKg = preferences?.targetWeightKg ?? null;

  const completedHabits = dailyLog?.completedHabits ?? [];
  const isRestDay = Boolean(dailyLog?.isRestDay);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--pillar-fitness)]" />
            <h1 className="text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">
              Fitness &amp; Recovery
            </h1>
            <Badge
              variant="outline"
              className="border-amber-500/30 bg-amber-500/10 font-mono text-[11px] text-amber-300"
            >
              {completedHabits.length} / {nonNegotiables.length} Habits
            </Badge>
            {isRestDay && (
              <Badge
                variant="outline"
                className="gap-1 border-amber-500/40 bg-amber-500/15 font-mono text-[11px] text-amber-200"
              >
                <Moon className="h-3 w-3" />
                Rest Day
              </Badge>
            )}
          </div>
          <p className="text-sm text-zinc-400">
            Low-pressure daily check-ins, flexible fuel tracking, quick workout
            splits, and 12-week consistency.
          </p>
        </div>

        <Badge
          variant="outline"
          className="border-[#27272A] bg-[#18181B] font-mono text-xs text-zinc-300"
        >
          {localToday}
        </Badge>
      </div>

      {/* Main Workspace Grid */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.25fr_1fr]">
        {/* Left Primary Column */}
        <div className="space-y-4">
          <EnergyHabitsCard
            energyRating={dailyLog?.energyRating ?? null}
            isRestDay={isRestDay}
            nonNegotiables={nonNegotiables}
            completedHabits={completedHabits}
            onUpdateLog={(payload) => upsertLog.mutate(payload)}
          />

          <WorkoutCard
            contextMode={contextMode}
            workout={
              dailyLog?.workout ?? {
                logged: false,
                splitName: "",
                feel: null,
                note: "",
                exercises: [],
              }
            }
            workoutSplits={workoutSplits}
            nonNegotiables={nonNegotiables}
            completedHabits={completedHabits}
            previousWorkout={previousWorkout}
            onSplitChange={setSplitDraft}
            onUpdateLog={(payload) => upsertLog.mutate(payload)}
          />

          <NutritionCard
            meals={dailyLog?.meals ?? []}
            fuelCheck={dailyLog?.fuelCheck ?? null}
            presets={presets}
            showMacroBars={showMacroBars}
            calorieTarget={calorieTarget}
            proteinTarget={proteinTarget}
            onUpdateLog={(payload) => upsertLog.mutate(payload)}
          />
        </div>

        {/* Right Analytics Column */}
        <div className="space-y-4">
          <FitnessHeatmap heatmap={heatmap} />

          <BodyWeightCard
            bodyWeightKg={dailyLog?.bodyWeightKg ?? null}
            targetWeightKg={targetWeightKg}
            weightHistory={weightHistory}
            onUpdateLog={(payload) => upsertLog.mutate(payload)}
          />
        </div>
      </div>
    </div>
  );
}
