"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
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
import { BodyWeightCard } from "@/components/fitness/BodyWeightCard";
import { EnergyHabitsCard } from "@/components/fitness/EnergyHabitsCard";
import { FitnessHeatmap } from "@/components/fitness/FitnessHeatmap";
import { NutritionCard } from "@/components/fitness/NutritionCard";
import { WorkoutCard } from "@/components/fitness/WorkoutCard";

interface FitnessColumnProps {
  todayIso: string;
}

export function FitnessColumn({ todayIso }: FitnessColumnProps) {
  const { contextMode } = useDayStackShell();
  const { data: preferences } = useUserPreferences();

  const [splitDraft, setSplitDraft] = useState<string | null>(null);
  const { data: logData } = useDailyLog(todayIso, splitDraft ?? undefined);
  const { data: presetsData } = useMealPresets();

  const upsertLog = useUpsertDailyLog(todayIso);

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
    <section aria-label="Fitness Pillar" className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--pillar-fitness)]" />
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-200">
            Fitness
          </h2>
          <Badge
            variant="outline"
            className="border-amber-500/30 bg-amber-500/10 font-mono text-[11px] text-amber-300"
          >
            {completedHabits.length} / {nonNegotiables.length} Habits
          </Badge>
        </div>

        <Link
          href="/fitness"
          className="inline-flex min-h-[44px] lg:min-h-0 lg:h-7 items-center gap-1 rounded-md border border-[#27272A] bg-[#18181B] px-2.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-zinc-50"
        >
          <span>Workspace</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-amber-400" />
        </Link>
      </div>

      <EnergyHabitsCard
        energyRating={dailyLog?.energyRating ?? null}
        isRestDay={isRestDay}
        nonNegotiables={nonNegotiables}
        completedHabits={completedHabits}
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

      <BodyWeightCard
        bodyWeightKg={dailyLog?.bodyWeightKg ?? null}
        targetWeightKg={targetWeightKg}
        weightHistory={weightHistory}
        onUpdateLog={(payload) => upsertLog.mutate(payload)}
      />

      <FitnessHeatmap heatmap={heatmap} />
    </section>
  );
}
