"use client";

import { useState } from "react";
import { format } from "date-fns";
import {
  BookOpen,
  Briefcase,
  Dumbbell,
  ListPlus,
  Pin,
  Plus,
  Scale,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { STUDY_ITEM_TYPES, type StudyItemType } from "@/lib/study-utils";
import { WORK_TASK_BUCKETS, type WorkTaskBucket } from "@/lib/work-utils";
import {
  useDailyLog,
  useUpsertDailyLog,
  type LoggedMealDTO,
} from "@/hooks/useDailyLog";
import {
  useBulkCreateStudyItems,
  useCreateStudyItem,
  useStudyItems,
} from "@/hooks/useStudyItems";
import { useUserPreferences } from "@/hooks/useUserPreferences";
import { useCreateWorkTask } from "@/hooks/useWorkTasks";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { AppTabId } from "@/components/shell/navigation";

type QuickAddMode = "work" | "prep" | "gym";

interface QuickAddSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTab: AppTabId;
  defaultTrackId?: string | null;
}

function mapTabToMode(tab: AppTabId): QuickAddMode {
  if (tab === "prep") return "prep";
  if (tab === "gym") return "gym";
  return "work";
}

export function QuickAddSheet({
  open,
  onOpenChange,
  defaultTab,
  defaultTrackId = null,
}: QuickAddSheetProps) {
  const localToday = format(new Date(), "yyyy-MM-dd");

  const [modeOverride, setModeOverride] = useState<QuickAddMode | null>(null);

  // Work state
  const [workTitle, setWorkTitle] = useState("");
  const [workBucket, setWorkBucket] = useState<WorkTaskBucket>("today");
  const [workLink, setWorkLink] = useState("");
  const [workNotes, setWorkNotes] = useState("");

  // Prep state
  const [prepBulkMode, setPrepBulkMode] = useState(false);
  const [prepTitle, setPrepTitle] = useState("");
  const [prepBulkText, setPrepBulkText] = useState("");
  const [prepTrackIdOverride, setPrepTrackIdOverride] = useState<string | null>(
    null
  );
  const [prepType, setPrepType] = useState<StudyItemType>("concept");
  const [prepLink, setPrepLink] = useState("");
  const [prepPinToday, setPrepPinToday] = useState(false);

  // Gym state
  const [mealName, setMealName] = useState("");
  const [mealCalories, setMealCalories] = useState("");
  const [mealProtein, setMealProtein] = useState("");
  const [weightInput, setWeightInput] = useState("");

  const { data: studyData } = useStudyItems();
  const { data: prefs } = useUserPreferences();
  const { data: dailyLogData } = useDailyLog(localToday);

  const createWorkTask = useCreateWorkTask();
  const createStudyItem = useCreateStudyItem();
  const bulkCreateStudyItems = useBulkCreateStudyItems();
  const upsertDailyLog = useUpsertDailyLog(localToday);

  const mode = modeOverride ?? mapTabToMode(defaultTab);
  const prepTrackId =
    prepTrackIdOverride ?? defaultTrackId ?? studyData?.tracks[0]?._id ?? "";

  const handleSheetOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setModeOverride(null);
      setPrepTrackIdOverride(null);
      setPrepBulkMode(false);
    }
    onOpenChange(nextOpen);
  };

  const handleSubmitWork = (e: React.FormEvent) => {
    e.preventDefault();
    const title = workTitle.trim();
    if (!title) return;

    createWorkTask.mutate({
      title,
      bucket: workBucket,
      link: workLink.trim(),
      notes: workNotes.trim(),
      pinnedToToday: workBucket === "today",
      localDate: localToday,
    });

    setWorkTitle("");
    setWorkLink("");
    setWorkNotes("");
    onOpenChange(false);
    toast.success("Added to Work");
  };

  const handleSubmitPrep = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedTrackId = prepTrackId || null;

    if (prepBulkMode) {
      const rawText = prepBulkText.trim();
      if (!rawText) return;
      bulkCreateStudyItems.mutate({
        rawText,
        trackId: resolvedTrackId,
        type: prepType,
        pinnedToToday: prepPinToday,
        localDate: localToday,
      });
      setPrepBulkText("");
      setPrepPinToday(false);
      onOpenChange(false);
      return;
    }

    const title = prepTitle.trim();
    if (!title) return;
    createStudyItem.mutate({
      title,
      trackId: resolvedTrackId,
      type: prepType,
      link: prepLink.trim(),
      pinnedToToday: prepPinToday,
      localDate: localToday,
    });
    setPrepTitle("");
    setPrepLink("");
    setPrepPinToday(false);
    onOpenChange(false);
    toast.success("Added to Prep");
  };

  const handleTapStaple = (name: string) => {
    const existingMeals = dailyLogData?.log.loggedMeals ?? [];
    upsertDailyLog.mutate({
      loggedMeals: [...existingMeals, { name, calories: null, protein: null }],
    });
    toast.success(`Logged ${name}`);
    onOpenChange(false);
  };

  const handleSubmitGym = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedMeal = mealName.trim();
    const trimmedWeight = weightInput.trim();

    if (!trimmedMeal && !trimmedWeight) return;

    const payload: {
      loggedMeals?: LoggedMealDTO[];
      bodyWeightKg?: number;
    } = {};

    if (trimmedMeal) {
      const existingMeals = dailyLogData?.log.loggedMeals ?? [];
      const kcal = mealCalories.trim() ? Number(mealCalories) : null;
      const prot = mealProtein.trim() ? Number(mealProtein) : null;
      payload.loggedMeals = [
        ...existingMeals,
        {
          name: trimmedMeal,
          calories: kcal !== null && !Number.isNaN(kcal) ? kcal : null,
          protein: prot !== null && !Number.isNaN(prot) ? prot : null,
        },
      ];
    }

    if (trimmedWeight) {
      const num = Number(trimmedWeight);
      if (!Number.isNaN(num) && num > 0 && num < 500) {
        payload.bodyWeightKg = num;
      }
    }

    upsertDailyLog.mutate(payload);
    setMealName("");
    setMealCalories("");
    setMealProtein("");
    setWeightInput("");
    onOpenChange(false);
    toast.success("Gym log updated");
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={handleSheetOpenChange}
      title="Quick Add"
      description="Capture a task, prep topic, meal, or weigh-in"
    >
      <div className="space-y-4">
        {/* Mode Segmented Control */}
        <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[#27272A] bg-[#09090B] p-1">
          <button
            type="button"
            onClick={() => setModeOverride("work")}
            className={cn(
              "flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-all active:scale-[0.97]",
              mode === "work"
                ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/40"
                : "text-zinc-400 hover:text-zinc-200"
            )}
          >
            <Briefcase className="h-3.5 w-3.5" />
            Work
          </button>
          <button
            type="button"
            onClick={() => setModeOverride("prep")}
            className={cn(
              "flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-all active:scale-[0.97]",
              mode === "prep"
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                : "text-zinc-400 hover:text-zinc-200"
            )}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Prep
          </button>
          <button
            type="button"
            onClick={() => setModeOverride("gym")}
            className={cn(
              "flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-all active:scale-[0.97]",
              mode === "gym"
                ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                : "text-zinc-400 hover:text-zinc-200"
            )}
          >
            <Dumbbell className="h-3.5 w-3.5" />
            Gym
          </button>
        </div>

        {/* WORK QUICK ADD */}
        {mode === "work" && (
          <form onSubmit={handleSubmitWork} className="space-y-3.5">
            <Input
              autoFocus
              value={workTitle}
              onChange={(e) => setWorkTitle(e.target.value)}
              placeholder="What needs to get done?"
              className="h-12 border-[#27272A] bg-[#09090B] text-base text-zinc-100 placeholder:text-zinc-500 select-text"
            />

            <div className="grid grid-cols-3 gap-2">
              {WORK_TASK_BUCKETS.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setWorkBucket(b)}
                  className={cn(
                    "min-h-[44px] rounded-xl border text-xs font-medium capitalize transition-all active:scale-[0.97]",
                    workBucket === b
                      ? "border-indigo-500/50 bg-indigo-500/15 text-indigo-300"
                      : "border-[#27272A] bg-[#09090B] text-zinc-400"
                  )}
                >
                  {b === "idea" ? "Ideas" : b}
                </button>
              ))}
            </div>

            <Input
              value={workLink}
              onChange={(e) => setWorkLink(e.target.value)}
              placeholder="Optional PR / ticket link"
              className="h-11 border-[#27272A] bg-[#09090B] text-sm text-zinc-100 placeholder:text-zinc-600 select-text"
            />

            <Textarea
              value={workNotes}
              onChange={(e) => setWorkNotes(e.target.value)}
              placeholder="Optional notes..."
              rows={2}
              className="border-[#27272A] bg-[#09090B] text-sm text-zinc-100 placeholder:text-zinc-600 select-text"
            />

            <Button
              type="submit"
              disabled={!workTitle.trim()}
              className="min-h-[48px] w-full rounded-xl bg-indigo-500 text-sm font-semibold text-white hover:bg-indigo-400 active:scale-[0.98]"
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Add Task
            </Button>
          </form>
        )}

        {/* PREP QUICK ADD */}
        {mode === "prep" && (
          <form onSubmit={handleSubmitPrep} className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setPrepBulkMode(false)}
                  className={cn(
                    "min-h-[40px] rounded-lg border px-3 text-xs font-medium transition-all active:scale-[0.97]",
                    !prepBulkMode
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : "border-[#27272A] bg-[#09090B] text-zinc-400"
                  )}
                >
                  Single Item
                </button>
                <button
                  type="button"
                  onClick={() => setPrepBulkMode(true)}
                  className={cn(
                    "flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-all active:scale-[0.97]",
                    prepBulkMode
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : "border-[#27272A] bg-[#09090B] text-zinc-400"
                  )}
                >
                  <ListPlus className="h-3.5 w-3.5" />
                  Bulk Paste
                </button>
              </div>

              <button
                type="button"
                onClick={() => setPrepPinToday((v) => !v)}
                className={cn(
                  "flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-all active:scale-[0.97]",
                  prepPinToday
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                    : "border-[#27272A] bg-[#09090B] text-zinc-400"
                )}
              >
                <Pin className="h-3.5 w-3.5" />
                Today
              </button>
            </div>

            {prepBulkMode ? (
              <Textarea
                autoFocus
                value={prepBulkText}
                onChange={(e) => setPrepBulkText(e.target.value)}
                placeholder={"Paste syllabus lines or problem list...\n- LRU Cache\n- Merge K Sorted Lists\n- Rate Limiter Design"}
                rows={5}
                className="border-[#27272A] bg-[#09090B] font-mono text-xs text-zinc-100 placeholder:text-zinc-600 select-text"
              />
            ) : (
              <Input
                autoFocus
                value={prepTitle}
                onChange={(e) => setPrepTitle(e.target.value)}
                placeholder="Topic, problem, or resource title"
                className="h-12 border-[#27272A] bg-[#09090B] text-base text-zinc-100 placeholder:text-zinc-500 select-text"
              />
            )}

            {/* Track selector pills */}
            <div className="flex flex-wrap gap-1.5">
              {(studyData?.tracks ?? []).map((track) => (
                <button
                  key={track._id}
                  type="button"
                  onClick={() => setPrepTrackIdOverride(track._id)}
                  className={cn(
                    "min-h-[40px] rounded-xl border px-3 text-xs font-medium transition-all active:scale-[0.97]",
                    prepTrackId === track._id
                      ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-200"
                      : "border-[#27272A] bg-[#09090B] text-zinc-400"
                  )}
                >
                  {track.name}
                </button>
              ))}
            </div>

            {/* Type selector */}
            <div className="grid grid-cols-3 gap-2">
              {STUDY_ITEM_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setPrepType(type)}
                  className={cn(
                    "min-h-[40px] rounded-xl border text-xs font-medium capitalize transition-all active:scale-[0.97]",
                    prepType === type
                      ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                      : "border-[#27272A] bg-[#09090B] text-zinc-400"
                  )}
                >
                  {type}
                </button>
              ))}
            </div>

            {!prepBulkMode && (
              <Input
                value={prepLink}
                onChange={(e) => setPrepLink(e.target.value)}
                placeholder="Optional link (LeetCode, docs, article)"
                className="h-11 border-[#27272A] bg-[#09090B] text-sm text-zinc-100 placeholder:text-zinc-600 select-text"
              />
            )}

            <Button
              type="submit"
              disabled={
                prepBulkMode ? !prepBulkText.trim() : !prepTitle.trim()
              }
              className="min-h-[48px] w-full rounded-xl bg-emerald-500 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 active:scale-[0.98]"
            >
              <Plus className="mr-1.5 h-4 w-4" />
              {prepBulkMode ? "Import Items" : "Add Prep Item"}
            </Button>
          </form>
        )}

        {/* GYM QUICK ADD */}
        {mode === "gym" && (
          <div className="space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-medium text-zinc-400">
                One-Tap Fuel Staples
              </p>
              <div className="flex flex-wrap gap-2">
                {(prefs?.mealStaples ?? []).map((staple) => (
                  <button
                    key={staple.name}
                    type="button"
                    onClick={() => handleTapStaple(staple.name)}
                    className="min-h-[44px] rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 text-xs font-medium text-zinc-200 transition-all hover:border-amber-500/40 hover:text-amber-200 active:scale-[0.97]"
                  >
                    + {staple.name}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={handleSubmitGym}
              className="space-y-3 border-t border-[#27272A] pt-3"
            >
              <Input
                value={mealName}
                onChange={(e) => setMealName(e.target.value)}
                placeholder="Other meal name (e.g. Paneer Bowl)"
                className="h-11 border-[#27272A] bg-[#09090B] text-sm text-zinc-100 placeholder:text-zinc-500 select-text"
              />

              <div className="grid grid-cols-2 gap-2">
                <Input
                  type="number"
                  inputMode="numeric"
                  value={mealCalories}
                  onChange={(e) => setMealCalories(e.target.value)}
                  placeholder="kcal (optional)"
                  className="h-11 border-[#27272A] bg-[#09090B] font-mono text-xs text-zinc-100 placeholder:text-zinc-600 select-text"
                />
                <Input
                  type="number"
                  inputMode="numeric"
                  value={mealProtein}
                  onChange={(e) => setMealProtein(e.target.value)}
                  placeholder="protein g (optional)"
                  className="h-11 border-[#27272A] bg-[#09090B] font-mono text-xs text-zinc-100 placeholder:text-zinc-600 select-text"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <Scale className="h-4 w-4 shrink-0 text-amber-400" />
                <Input
                  type="number"
                  step="0.1"
                  inputMode="decimal"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  placeholder="Today's body weight (optional)"
                  className="h-11 border-[#27272A] bg-[#09090B] font-mono text-sm text-zinc-100 placeholder:text-zinc-600 select-text"
                />
                <span className="font-mono text-xs text-zinc-400">kg</span>
              </div>

              <Button
                type="submit"
                disabled={!mealName.trim() && !weightInput.trim()}
                className="min-h-[48px] w-full rounded-xl bg-amber-500 text-sm font-semibold text-zinc-950 hover:bg-amber-400 active:scale-[0.98]"
              >
                Save to Today
              </Button>
            </form>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
