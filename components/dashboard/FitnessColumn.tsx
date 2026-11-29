"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Flame,
  Plus,
  Scale,
  Trash2,
  Utensils,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";
import { useDayStackShell } from "@/components/shell/AppShell";
import {
  useCreateMealPreset,
  useDailyLog,
  useDeleteMealPreset,
  useMealPresets,
  useUpsertDailyLog,
  type PreviousWorkout,
} from "@/hooks/useDailyLog";
import { useUserPreferences } from "@/hooks/useUserPreferences";
import type { IWorkoutExercise } from "@/models/DailyLog";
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
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface FitnessColumnProps {
  todayIso: string;
}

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
  if (allUniform) {
    return `Prev: ${match.sets.length}×${first.reps} @ ${first.weightKg}kg`;
  }

  const best = match.sets.reduce((top, curr) => {
    const topScore = top.weightKg * 1000 + top.reps;
    const currScore = curr.weightKg * 1000 + curr.reps;
    return currScore > topScore ? curr : top;
  }, first);

  return `Prev: ${match.sets.length} sets · best ${best.reps} @ ${best.weightKg}kg`;
}

const emptySubscribe = () => () => {};

export function FitnessColumn({ todayIso }: FitnessColumnProps) {
  const { contextMode } = useDayStackShell();
  const { data: preferences } = useUserPreferences();
  const [splitDraft, setSplitDraft] = useState<string | null>(null);
  const { data: logData } = useDailyLog(todayIso, splitDraft ?? undefined);
  const { data: presetsData } = useMealPresets();

  const effectiveSplit =
    splitDraft ?? logData?.log.workout?.splitName ?? "";
  const upsertLog = useUpsertDailyLog(todayIso, effectiveSplit);
  const createPreset = useCreateMealPreset();
  const deletePreset = useDeleteMealPreset();

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [weightDraft, setWeightDraft] = useState<string>("");
  const [weightFocused, setWeightFocused] = useState(false);

  const [presetPopoverOpen, setPresetPopoverOpen] = useState(false);
  const [presetName, setPresetName] = useState("");
  const [presetCalories, setPresetCalories] = useState("");
  const [presetProtein, setPresetProtein] = useState("");

  const [mealName, setMealName] = useState("");
  const [mealCalories, setMealCalories] = useState("");
  const [mealProtein, setMealProtein] = useState("");

  const [workoutExpanded, setWorkoutExpanded] = useState(false);
  const [exercisesDraft, setExercisesDraft] = useState<IWorkoutExercise[] | null>(
    null
  );

  const dailyLog = logData?.log;
  const weightHistory = logData?.weightHistory ?? [];
  const previousWorkout = logData?.previousWorkout ?? null;
  const presets = presetsData?.presets ?? [];

  const nonNegotiables = preferences?.nonNegotiables ?? [
    "Workout",
    "Creatine",
    "Protein Target",
    "3L Water",
  ];
  const completedHabits = dailyLog?.completedHabits ?? [];
  const energyRating = dailyLog?.energyRating ?? null;
  const meals = useMemo(() => dailyLog?.meals ?? [], [dailyLog?.meals]);

  const calorieTarget = preferences?.dailyCalorieTarget ?? 2400;
  const proteinTarget = preferences?.dailyProteinTarget ?? 160;

  const totals = useMemo(
    () =>
      meals.reduce(
        (acc, meal) => ({
          calories: acc.calories + meal.calories,
          protein: acc.protein + meal.protein,
        }),
        { calories: 0, protein: 0 }
      ),
    [meals]
  );

  const caloriePct = Math.min(
    100,
    Math.round((totals.calories / Math.max(1, calorieTarget)) * 100)
  );
  const proteinPct = Math.min(
    100,
    Math.round((totals.protein / Math.max(1, proteinTarget)) * 100)
  );

  const displayedWeight = weightFocused
    ? weightDraft
    : dailyLog?.bodyWeightKg !== null && dailyLog?.bodyWeightKg !== undefined
      ? String(dailyLog.bodyWeightKg)
      : "";

  const activeExercises: IWorkoutExercise[] =
    exercisesDraft ?? dailyLog?.workout?.exercises ?? [];

  const handleSetEnergy = (rating: number) => {
    upsertLog.mutate({
      energyRating: energyRating === rating ? null : rating,
    });
  };

  const handleToggleHabit = (habit: string) => {
    const exists = completedHabits.includes(habit);
    const nextHabits = exists
      ? completedHabits.filter((h) => h !== habit)
      : [...completedHabits, habit];
    upsertLog.mutate({ completedHabits: nextHabits });
  };

  const handleLogMeal = (name: string, calories: number, protein: number) => {
    upsertLog.mutate({
      meals: [...meals, { name, calories, protein }],
    });
  };

  const handleRemoveMeal = (idx: number) => {
    upsertLog.mutate({
      meals: meals.filter((_, i) => i !== idx),
    });
  };

  const handleAddCustomMeal = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = mealName.trim();
    const cal = Number(mealCalories);
    const pro = Number(mealProtein);
    if (!trimmed || Number.isNaN(cal) || Number.isNaN(pro)) return;

    handleLogMeal(trimmed, Math.max(0, cal), Math.max(0, pro));
    setMealName("");
    setMealCalories("");
    setMealProtein("");
  };

  const handleCreatePreset = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = presetName.trim();
    const cal = Number(presetCalories);
    const pro = Number(presetProtein);
    if (!trimmed || Number.isNaN(cal) || Number.isNaN(pro)) return;

    createPreset.mutate({
      name: trimmed,
      calories: Math.max(0, cal),
      protein: Math.max(0, pro),
    });
    setPresetName("");
    setPresetCalories("");
    setPresetProtein("");
    setPresetPopoverOpen(false);
  };

  const handleSaveWeight = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      if (dailyLog?.bodyWeightKg !== null) {
        upsertLog.mutate({ bodyWeightKg: null });
      }
      return;
    }
    const num = Number(trimmed);
    if (!Number.isNaN(num) && num > 0 && num < 500) {
      upsertLog.mutate({ bodyWeightKg: num });
    }
  };

  const handleAddExercise = () => {
    setExercisesDraft([
      ...activeExercises,
      { name: "", sets: [{ reps: 8, weightKg: 20 }] },
    ]);
  };

  const handleSaveWorkout = () => {
    const cleanedExercises = activeExercises
      .filter((ex) => ex.name.trim().length > 0)
      .map((ex) => ({
        name: ex.name.trim(),
        sets: ex.sets.map((s) => ({
          reps: Math.max(0, Math.round(Number(s.reps) || 0)),
          weightKg: Math.max(0, Number(s.weightKg) || 0),
        })),
      }));

    upsertLog.mutate({
      workout: {
        splitName: effectiveSplit.trim(),
        exercises: cleanedExercises,
      },
    });
    setExercisesDraft(null);
  };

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
      </div>

      {/* Morning Energy + Daily Non-Negotiables */}
      <Card className="border border-[#27272A] bg-[#18181B] ring-0">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-zinc-100">
              <Zap className="h-4 w-4 text-[var(--pillar-fitness)]" />
              Energy &amp; Non-Negotiables
            </CardTitle>
            {energyRating && (
              <span className="font-mono text-xs text-amber-300">
                {energyRating}/5
              </span>
            )}
          </div>
          <CardDescription className="text-xs text-zinc-400">
            Morning check-in and one-tap daily habits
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

          {/* Non-Negotiables Pills (min-h-[44px]) */}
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

      {/* Macros & Meal Presets */}
      <Card className="border border-[#27272A] bg-[#18181B] ring-0">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-zinc-100">
              <Flame className="h-4 w-4 text-[var(--pillar-fitness)]" />
              Nutrition &amp; Presets
            </CardTitle>

            <Popover open={presetPopoverOpen} onOpenChange={setPresetPopoverOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-[44px] lg:min-h-0 lg:h-7 gap-1 border-[#27272A] bg-[#09090B] px-2 text-xs text-zinc-300 hover:bg-zinc-800"
                >
                  <Plus className="h-3 w-3 text-[var(--pillar-fitness)]" />
                  New Preset
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                className="w-64 border border-[#27272A] bg-[#18181B] p-3 text-zinc-100"
              >
                <form onSubmit={handleCreatePreset} className="space-y-2.5">
                  <p className="text-xs font-semibold text-zinc-100">
                    Save Meal Preset
                  </p>
                  <div className="space-y-1">
                    <Label
                      htmlFor="preset-name"
                      className="text-[11px] text-zinc-400"
                    >
                      Name
                    </Label>
                    <Input
                      id="preset-name"
                      required
                      value={presetName}
                      onChange={(e) => setPresetName(e.target.value)}
                      placeholder="Whey + Oats"
                      className="h-8 border-[#27272A] bg-[#09090B] text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label
                        htmlFor="preset-cal"
                        className="text-[11px] text-zinc-400"
                      >
                        Calories
                      </Label>
                      <Input
                        id="preset-cal"
                        type="number"
                        min={0}
                        required
                        value={presetCalories}
                        onChange={(e) => setPresetCalories(e.target.value)}
                        placeholder="420"
                        className="h-8 border-[#27272A] bg-[#09090B] font-mono text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label
                        htmlFor="preset-pro"
                        className="text-[11px] text-zinc-400"
                      >
                        Protein (g)
                      </Label>
                      <Input
                        id="preset-pro"
                        type="number"
                        min={0}
                        required
                        value={presetProtein}
                        onChange={(e) => setPresetProtein(e.target.value)}
                        placeholder="35"
                        className="h-8 border-[#27272A] bg-[#09090B] font-mono text-xs"
                      />
                    </div>
                  </div>
                  <Button
                    type="submit"
                    size="sm"
                    className="w-full bg-amber-500 text-zinc-950 font-medium hover:bg-amber-400"
                  >
                    Save Preset
                  </Button>
                </form>
              </PopoverContent>
            </Popover>
          </div>
        </CardHeader>

        <CardContent className="space-y-3.5">
          {/* Progress Bars */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5 rounded-lg border border-[#27272A] bg-[#09090B]/70 p-2.5">
              <div className="flex items-baseline justify-between">
                <span className="text-[11px] text-zinc-400">Calories</span>
                <span className="font-mono text-xs text-zinc-200">
                  {totals.calories}/{calorieTarget}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full rounded-full bg-amber-400 transition-all"
                  style={{ width: `${caloriePct}%` }}
                />
              </div>
            </div>

            <div className="space-y-1.5 rounded-lg border border-[#27272A] bg-[#09090B]/70 p-2.5">
              <div className="flex items-baseline justify-between">
                <span className="text-[11px] text-zinc-400">Protein</span>
                <span className="font-mono text-xs text-zinc-200">
                  {totals.protein}g/{proteinTarget}g
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="h-full rounded-full bg-amber-500 transition-all"
                  style={{ width: `${proteinPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* 1-Tap Meal Presets */}
          {presets.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {presets.map((preset) => (
                <div
                  key={preset._id}
                  className="inline-flex items-center overflow-hidden rounded-lg border border-[#27272A] bg-[#09090B]"
                >
                  <button
                    type="button"
                    onClick={() =>
                      handleLogMeal(
                        preset.name,
                        preset.calories,
                        preset.protein
                      )
                    }
                    className="min-h-[44px] lg:min-h-0 flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-zinc-200 hover:bg-amber-500/15 hover:text-amber-200"
                  >
                    <Utensils className="h-3 w-3 text-amber-400" />
                    <span>{preset.name}</span>
                    <span className="font-mono text-[10px] text-zinc-500">
                      {preset.protein}g
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deletePreset.mutate(preset._id)}
                    aria-label={`Delete preset ${preset.name}`}
                    className="min-h-[44px] min-w-[32px] lg:min-h-0 lg:px-1.5 text-zinc-600 hover:text-rose-400"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Quick Custom Meal Input */}
          <form
            onSubmit={handleAddCustomMeal}
            className="grid grid-cols-12 gap-1.5"
          >
            <Input
              value={mealName}
              onChange={(e) => setMealName(e.target.value)}
              placeholder="Meal"
              className="col-span-5 h-11 lg:h-8 border-[#27272A] bg-[#09090B] text-xs"
            />
            <Input
              type="number"
              min={0}
              value={mealCalories}
              onChange={(e) => setMealCalories(e.target.value)}
              placeholder="kcal"
              className="col-span-3 h-11 lg:h-8 border-[#27272A] bg-[#09090B] font-mono text-xs"
            />
            <Input
              type="number"
              min={0}
              value={mealProtein}
              onChange={(e) => setMealProtein(e.target.value)}
              placeholder="g pro"
              className="col-span-2 h-11 lg:h-8 border-[#27272A] bg-[#09090B] font-mono text-xs"
            />
            <Button
              type="submit"
              size="sm"
              className="col-span-2 h-11 lg:h-8 bg-amber-500 text-zinc-950 hover:bg-amber-400"
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </form>

          {/* Logged Meals Today */}
          {meals.length > 0 && (
            <div className="space-y-1 max-h-32 overflow-y-auto pr-1">
              {meals.map((meal, idx) => (
                <div
                  key={`${meal.name}-${idx}`}
                  className="flex items-center justify-between rounded-md border border-[#27272A]/80 bg-[#09090B]/50 px-2.5 py-1.5 text-xs"
                >
                  <span className="truncate text-zinc-200">{meal.name}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-[11px] text-zinc-400">
                      {meal.calories} kcal · {meal.protein}g
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveMeal(idx)}
                      aria-label={`Remove ${meal.name}`}
                      className="text-zinc-600 hover:text-rose-400"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Weight Tracker + 30-day AreaChart */}
      <Card className="border border-[#27272A] bg-[#18181B] ring-0">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-zinc-100">
              <Scale className="h-4 w-4 text-[var(--pillar-fitness)]" />
              Body Weight (30d)
            </CardTitle>
            <div className="flex items-center gap-1.5">
              <Input
                type="number"
                step="0.1"
                min={20}
                max={400}
                value={displayedWeight}
                onFocus={() => {
                  setWeightDraft(
                    dailyLog?.bodyWeightKg !== null &&
                      dailyLog?.bodyWeightKg !== undefined
                      ? String(dailyLog.bodyWeightKg)
                      : ""
                  );
                  setWeightFocused(true);
                }}
                onChange={(e) => setWeightDraft(e.target.value)}
                onBlur={() => {
                  setWeightFocused(false);
                  handleSaveWeight(weightDraft);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.currentTarget.blur();
                  }
                }}
                placeholder="kg"
                aria-label="Today's body weight in kg"
                className="h-9 lg:h-7 w-20 border-[#27272A] bg-[#09090B] text-right font-mono text-xs text-zinc-100"
              />
              <span className="font-mono text-xs text-zinc-500">kg</span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {mounted && weightHistory.length > 0 ? (
            <div className="h-28 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={weightHistory}
                  margin={{ top: 6, right: 4, left: -24, bottom: 0 }}
                >
                  <defs>
                    <linearGradient
                      id="weightAmberGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#F59E0B"
                        stopOpacity={0.35}
                      />
                      <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="date"
                    tickFormatter={(v: string) => v.slice(5)}
                    tick={{ fill: "#71717A", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={["dataMin - 1", "dataMax + 1"]}
                    tick={{ fill: "#71717A", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: "#09090B",
                      border: "1px solid #27272A",
                      borderRadius: "8px",
                      fontSize: "11px",
                      color: "#FAFAFA",
                    }}
                    formatter={(val) => [`${val} kg`, "Weight"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="bodyWeightKg"
                    stroke="#F59E0B"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#weightAmberGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-[#27272A] bg-[#09090B]/50 py-5 text-center text-xs text-zinc-500">
              Enter today&apos;s weigh-in above to plot your 30-day trendline.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Expandable Quick Workout Log (adapts to Travel & Rest Day modes) */}
      {contextMode === "rest" ? (
        <Card className="border border-[#27272A] bg-[#18181B] ring-0">
          <CardContent className="flex items-center justify-between gap-3 py-4">
            <div className="flex items-center gap-2.5">
              <Dumbbell className="h-4 w-4 text-zinc-400" />
              <div>
                <p className="text-sm font-medium text-zinc-100">
                  Recovery Day
                </p>
                <p className="text-xs text-zinc-500">
                  Workout logger paused — focus on nutrition, hydration &amp;
                  sleep.
                </p>
              </div>
            </div>
            <Badge
              variant="outline"
              className="border-emerald-500/30 bg-emerald-500/10 font-mono text-[11px] text-emerald-300"
            >
              Rest Day
            </Badge>
          </CardContent>
        </Card>
      ) : (
        <Card className="border border-[#27272A] bg-[#18181B] ring-0">
          <CardHeader className="pb-2">
            <button
              type="button"
              onClick={() => setWorkoutExpanded((prev) => !prev)}
              className="flex min-h-[44px] lg:min-h-0 w-full items-center justify-between text-left"
            >
              <div className="flex items-center gap-2">
                <Dumbbell className="h-4 w-4 text-[var(--pillar-fitness)]" />
                <div>
                  <CardTitle className="flex items-center gap-2 text-sm font-medium text-zinc-100">
                    <span>Quick Workout Log</span>
                    {contextMode === "travel" && (
                      <Badge
                        variant="outline"
                        className="border-amber-500/30 bg-amber-500/10 font-mono text-[10px] text-amber-300"
                      >
                        Travel Mode
                      </Badge>
                    )}
                  </CardTitle>
                  <CardDescription className="text-xs text-zinc-400">
                    {contextMode === "travel" && !workoutExpanded
                      ? "Collapsed in Travel mode · tap to log bodyweight/hotel session"
                      : effectiveSplit
                        ? `${effectiveSplit} · ${activeExercises.length} exercise${activeExercises.length === 1 ? "" : "s"}`
                        : "Progressive overload tracker"}
                  </CardDescription>
                </div>
              </div>
              {workoutExpanded ? (
                <ChevronUp className="h-4 w-4 text-zinc-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-zinc-400" />
              )}
            </button>
          </CardHeader>

          {workoutExpanded && (
          <CardContent className="space-y-3 pt-2">
            <div className="flex items-center gap-2">
              <Input
                value={effectiveSplit}
                onChange={(e) => setSplitDraft(e.target.value)}
                placeholder="Split name (e.g., Push, Pull, Legs)"
                className="h-10 lg:h-8 border-[#27272A] bg-[#09090B] text-xs text-zinc-100"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddExercise}
                className="min-h-[44px] lg:min-h-0 lg:h-8 shrink-0 border-[#27272A] bg-[#09090B] text-xs text-zinc-200 hover:bg-zinc-800"
              >
                <Plus className="mr-1 h-3.5 w-3.5 text-amber-400" />
                Exercise
              </Button>
            </div>

            {previousWorkout && (
              <p className="font-mono text-[11px] text-zinc-500">
                Comparing against {previousWorkout.splitName} on{" "}
                {previousWorkout.date}
              </p>
            )}

            <div className="space-y-2.5">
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
                          <span className="w-10 font-mono text-[11px] text-zinc-500">
                            S{setIdx + 1}
                          </span>
                          <Input
                            type="number"
                            min={0}
                            value={set.reps}
                            onChange={(e) => {
                              const reps = Number(e.target.value) || 0;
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
                            reps ×
                          </span>
                          <Input
                            type="number"
                            step="0.5"
                            min={0}
                            value={set.weightKg}
                            onChange={(e) => {
                              const weightKg = Number(e.target.value) || 0;
                              const next = activeExercises.map((ex, i) =>
                                i === exIdx
                                  ? {
                                      ...ex,
                                      sets: ex.sets.map((s, si) =>
                                        si === setIdx ? { ...s, weightKg } : s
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
                          ] ?? { reps: 8, weightKg: 20 };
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

            <Button
              type="button"
              size="sm"
              onClick={handleSaveWorkout}
              className="min-h-[44px] lg:min-h-0 w-full bg-amber-500 text-zinc-950 font-medium hover:bg-amber-400"
            >
              Save Workout
            </Button>
          </CardContent>
        )}
      </Card>
      )}
    </section>
  );
}
