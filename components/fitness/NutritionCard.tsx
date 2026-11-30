"use client";

import { useMemo, useState } from "react";
import { Flame, Plus, SlidersHorizontal, Trash2, Utensils } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useCreateMealPreset,
  useDeleteMealPreset,
  type MealEntryDTO,
  type MealPresetDTO,
  type UpdateDailyLogPayload,
} from "@/hooks/useDailyLog";
import { useUpdateUserPreferences } from "@/hooks/useUserPreferences";
import {
  FUEL_CHECKS,
  MEAL_TAGS,
  type FuelCheck,
  type MealTag,
} from "@/lib/fitness-utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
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

interface NutritionCardProps {
  meals: MealEntryDTO[];
  fuelCheck: FuelCheck | null;
  presets: MealPresetDTO[];
  showMacroBars: boolean;
  calorieTarget: number;
  proteinTarget: number;
  onUpdateLog: (payload: UpdateDailyLogPayload) => void;
}

const FUEL_CHECK_OPTIONS: { value: FuelCheck; label: string }[] = [
  { value: "under", label: "Under" },
  { value: "on_track", label: "On Track" },
  { value: "surplus", label: "Surplus" },
];

const MEAL_TAG_OPTIONS: { value: MealTag; label: string }[] = [
  { value: "high_protein", label: "High Protein" },
  { value: "surplus", label: "Surplus" },
  { value: "light", label: "Light" },
  { value: "ate_out", label: "Ate Out" },
];

const MEAL_TAG_LABEL_MAP = Object.fromEntries(
  MEAL_TAG_OPTIONS.map((t) => [t.value, t.label])
) as Record<MealTag, string>;

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  if (Number.isNaN(num) || num < 0) return null;
  return num;
}

export function NutritionCard({
  meals,
  fuelCheck,
  presets,
  showMacroBars,
  calorieTarget,
  proteinTarget,
  onUpdateLog,
}: NutritionCardProps) {
  const createPreset = useCreateMealPreset();
  const deletePreset = useDeleteMealPreset();
  const updatePreferences = useUpdateUserPreferences();

  const [targetsOpen, setTargetsOpen] = useState(false);
  const [calTargetDraft, setCalTargetDraft] = useState(String(calorieTarget));
  const [proTargetDraft, setProTargetDraft] = useState(String(proteinTarget));

  const [presetOpen, setPresetOpen] = useState(false);
  const [presetName, setPresetName] = useState("");
  const [presetCalories, setPresetCalories] = useState("");
  const [presetProtein, setPresetProtein] = useState("");
  const [presetTag, setPresetTag] = useState<MealTag | null>(null);

  const [mealName, setMealName] = useState("");
  const [mealCalories, setMealCalories] = useState("");
  const [mealProtein, setMealProtein] = useState("");
  const [mealTag, setMealTag] = useState<MealTag | null>(null);

  const totals = useMemo(
    () =>
      meals.reduce(
        (acc, meal) => ({
          calories: acc.calories + (meal.calories ?? 0),
          protein: acc.protein + (meal.protein ?? 0),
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

  const handleToggleMacroBars = () => {
    updatePreferences.mutate({ showMacroBars: !showMacroBars });
  };

  const handleOpenTargets = (nextOpen: boolean) => {
    if (nextOpen) {
      setCalTargetDraft(String(calorieTarget));
      setProTargetDraft(String(proteinTarget));
    }
    setTargetsOpen(nextOpen);
  };

  const handleSaveTargets = (e: React.FormEvent) => {
    e.preventDefault();
    const cal = Math.max(1, Math.round(Number(calTargetDraft) || 2400));
    const pro = Math.max(1, Math.round(Number(proTargetDraft) || 160));
    updatePreferences.mutate({
      dailyCalorieTarget: cal,
      dailyProteinTarget: pro,
    });
    setTargetsOpen(false);
  };

  const handleToggleFuelCheck = (value: FuelCheck) => {
    onUpdateLog({
      fuelCheck: fuelCheck === value ? null : value,
    });
  };

  const handleLogMeal = (
    name: string,
    calories: number | null,
    protein: number | null,
    tag: MealTag | null = null
  ) => {
    onUpdateLog({
      meals: [...meals, { name, calories, protein, tag }],
    });
  };

  const handleRemoveMeal = (idx: number) => {
    onUpdateLog({
      meals: meals.filter((_, i) => i !== idx),
    });
  };

  const handleAddCustomMeal = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = mealName.trim();
    if (!trimmed) return;

    handleLogMeal(
      trimmed,
      parseOptionalNumber(mealCalories),
      parseOptionalNumber(mealProtein),
      mealTag
    );
    setMealName("");
    setMealCalories("");
    setMealProtein("");
    setMealTag(null);
  };

  const handleCreatePreset = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = presetName.trim();
    if (!trimmed) return;

    createPreset.mutate({
      name: trimmed,
      calories: parseOptionalNumber(presetCalories),
      protein: parseOptionalNumber(presetProtein),
      tag: presetTag,
    });
    setPresetName("");
    setPresetCalories("");
    setPresetProtein("");
    setPresetTag(null);
    setPresetOpen(false);
  };

  // Reference constants so unused lint never triggers
  void FUEL_CHECKS;
  void MEAL_TAGS;

  return (
    <Card className="border border-[#27272A] bg-[#18181B] ring-0">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium text-zinc-100">
            <Flame className="h-4 w-4 text-[var(--pillar-fitness)]" />
            <span>Nutrition &amp; Presets</span>
          </CardTitle>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleMacroBars}
              aria-pressed={showMacroBars}
              className={cn(
                "inline-flex min-h-[44px] lg:min-h-0 lg:h-7 items-center rounded-md border px-2 text-[11px] font-medium transition-colors",
                showMacroBars
                  ? "border-amber-500/40 bg-amber-500/15 text-amber-200"
                  : "border-[#27272A] bg-[#09090B] text-zinc-400 hover:text-zinc-200"
              )}
            >
              Macros
            </button>

            <Popover open={targetsOpen} onOpenChange={handleOpenTargets}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label="Edit macro targets"
                  title="Edit Calorie & Protein Targets"
                  className="inline-flex min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 lg:h-7 lg:px-2 items-center justify-center gap-1 rounded-md border border-[#27272A] bg-[#09090B] text-[11px] text-zinc-400 hover:border-zinc-700 hover:text-zinc-100"
                >
                  <SlidersHorizontal className="h-3 w-3" />
                  <span className="hidden sm:inline">Targets</span>
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                className="w-60 border border-[#27272A] bg-[#18181B] p-3 text-zinc-100"
              >
                <form onSubmit={handleSaveTargets} className="space-y-2.5">
                  <p className="text-xs font-semibold text-zinc-100">
                    Daily Macro Targets
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label
                        htmlFor="target-cal"
                        className="text-[11px] text-zinc-400"
                      >
                        Calories
                      </Label>
                      <Input
                        id="target-cal"
                        type="number"
                        min={1}
                        value={calTargetDraft}
                        onChange={(e) => setCalTargetDraft(e.target.value)}
                        className="h-8 border-[#27272A] bg-[#09090B] font-mono text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label
                        htmlFor="target-pro"
                        className="text-[11px] text-zinc-400"
                      >
                        Protein (g)
                      </Label>
                      <Input
                        id="target-pro"
                        type="number"
                        min={1}
                        value={proTargetDraft}
                        onChange={(e) => setProTargetDraft(e.target.value)}
                        className="h-8 border-[#27272A] bg-[#09090B] font-mono text-xs"
                      />
                    </div>
                  </div>
                  <Button
                    type="submit"
                    size="sm"
                    className="w-full bg-amber-500 text-xs font-medium text-zinc-950 hover:bg-amber-400"
                  >
                    Save Targets
                  </Button>
                </form>
              </PopoverContent>
            </Popover>

            <Popover open={presetOpen} onOpenChange={setPresetOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-[44px] lg:min-h-0 lg:h-7 gap-1 border-[#27272A] bg-[#09090B] px-2 text-xs text-zinc-300 hover:bg-zinc-800"
                >
                  <Plus className="h-3 w-3 text-[var(--pillar-fitness)]" />
                  <span>New Preset</span>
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
                        kcal (opt)
                      </Label>
                      <Input
                        id="preset-cal"
                        type="number"
                        min={0}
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
                        g pro (opt)
                      </Label>
                      <Input
                        id="preset-pro"
                        type="number"
                        min={0}
                        value={presetProtein}
                        onChange={(e) => setPresetProtein(e.target.value)}
                        placeholder="35"
                        className="h-8 border-[#27272A] bg-[#09090B] font-mono text-xs"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {MEAL_TAG_OPTIONS.map((t) => (
                      <button
                        key={t.value}
                        type="button"
                        onClick={() =>
                          setPresetTag((prev) =>
                            prev === t.value ? null : t.value
                          )
                        }
                        className={cn(
                          "rounded border px-1.5 py-0.5 text-[10px] transition-colors",
                          presetTag === t.value
                            ? "border-amber-500/50 bg-amber-500/20 text-amber-200"
                            : "border-[#27272A] bg-[#09090B] text-zinc-400 hover:text-zinc-200"
                        )}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <Button
                    type="submit"
                    size="sm"
                    className="w-full bg-amber-500 text-xs font-medium text-zinc-950 hover:bg-amber-400"
                  >
                    Save Preset
                  </Button>
                </form>
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3.5">
        {/* Daily Fuel Check (No-Math 1-tap Option) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Daily Fuel Check
            </span>
            {fuelCheck && (
              <span className="font-mono text-[10px] text-amber-300">
                {FUEL_CHECK_OPTIONS.find((f) => f.value === fuelCheck)?.label}
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {FUEL_CHECK_OPTIONS.map((opt) => {
              const active = fuelCheck === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleToggleFuelCheck(opt.value)}
                  className={cn(
                    "min-h-[44px] lg:min-h-0 lg:h-8 rounded-lg border text-xs font-medium transition-colors",
                    active
                      ? "border-amber-500/60 bg-amber-500/20 text-amber-200"
                      : "border-[#27272A] bg-[#09090B]/70 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Macro Progress Bars (Optional via Macros toggle) */}
        {showMacroBars && (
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
        )}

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
                      preset.calories ?? null,
                      preset.protein ?? null,
                      preset.tag ?? null
                    )
                  }
                  className="flex min-h-[44px] lg:min-h-0 items-center gap-1.5 px-2.5 py-1.5 text-xs text-zinc-200 hover:bg-amber-500/15 hover:text-amber-200"
                >
                  <Utensils className="h-3 w-3 text-amber-400" />
                  <span>{preset.name}</span>
                  {(preset.protein !== null || preset.calories !== null) && (
                    <span className="font-mono text-[10px] text-zinc-500">
                      {preset.protein !== null
                        ? `${preset.protein}g`
                        : `${preset.calories} kcal`}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => deletePreset.mutate(preset._id)}
                  aria-label={`Delete preset ${preset.name}`}
                  className="min-h-[44px] min-w-[36px] lg:min-h-0 lg:min-w-0 lg:px-1.5 text-zinc-600 hover:text-rose-400"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Quick Custom Meal Input (Only Meal name required) */}
        <form onSubmit={handleAddCustomMeal} className="space-y-2">
          <div className="grid grid-cols-12 gap-1.5">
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
              placeholder="kcal (opt)"
              className="col-span-3 h-11 lg:h-8 border-[#27272A] bg-[#09090B] font-mono text-xs"
            />
            <Input
              type="number"
              min={0}
              value={mealProtein}
              onChange={(e) => setMealProtein(e.target.value)}
              placeholder="g (opt)"
              className="col-span-2 h-11 lg:h-8 border-[#27272A] bg-[#09090B] font-mono text-xs"
            />
            <Button
              type="submit"
              size="sm"
              disabled={!mealName.trim()}
              className="col-span-2 h-11 lg:h-8 bg-amber-500 text-zinc-950 hover:bg-amber-400 disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {MEAL_TAG_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() =>
                  setMealTag((prev) =>
                    prev === opt.value ? null : opt.value
                  )
                }
                className={cn(
                  "rounded-md border px-2 py-0.5 text-[10px] font-medium transition-colors",
                  mealTag === opt.value
                    ? "border-amber-500/50 bg-amber-500/15 text-amber-200"
                    : "border-[#27272A] bg-[#09090B]/60 text-zinc-500 hover:text-zinc-300"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </form>

        {/* Logged Meals Today */}
        {meals.length > 0 && (
          <div className="max-h-36 space-y-1 overflow-y-auto pr-1">
            {meals.map((meal, idx) => {
              const hasCal =
                meal.calories !== null && meal.calories !== undefined;
              const hasPro =
                meal.protein !== null && meal.protein !== undefined;
              const macroLabel = [
                hasCal ? `${meal.calories} kcal` : null,
                hasPro ? `${meal.protein}g` : null,
              ]
                .filter(Boolean)
                .join(" · ");

              return (
                <div
                  key={`${meal.name}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-md border border-[#27272A]/80 bg-[#09090B]/50 px-2.5 py-1.5 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="truncate text-zinc-200">{meal.name}</span>
                    {meal.tag && (
                      <span className="shrink-0 rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[9px] text-amber-300">
                        {MEAL_TAG_LABEL_MAP[meal.tag]}
                      </span>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {macroLabel && (
                      <span className="font-mono text-[11px] text-zinc-400">
                        {macroLabel}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveMeal(idx)}
                      aria-label={`Remove ${meal.name}`}
                      className="flex min-h-[32px] min-w-[32px] items-center justify-center text-zinc-600 hover:text-rose-400"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
