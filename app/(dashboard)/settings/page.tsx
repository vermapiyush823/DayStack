"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ChevronRight,
  Dumbbell,
  Pencil,
  Plus,
  Scale,
  Sparkles,
  Trash2,
  User as UserIcon,
  Utensils,
} from "lucide-react";
import { toast } from "sonner";
import {
  DEFAULT_ESSENTIALS,
  DEFAULT_MEAL_STAPLES,
  DEFAULT_WEEKLY_SPLIT,
} from "@/lib/fitness-utils";
import {
  useUpdateUserPreferences,
  useUserPreferences,
} from "@/hooks/useUserPreferences";
import { InstallPrompt } from "@/components/InstallPrompt";
import { WeeklySplitEditorSheet } from "@/components/gym/WeeklySplitEditorSheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function SettingsPage() {
  const { data: prefs, isLoading } = useUserPreferences();
  const updatePrefs = useUpdateUserPreferences();

  const [newEssential, setNewEssential] = useState("");
  const [newStapleName, setNewStapleName] = useState("");
  const [newStapleNote, setNewStapleNote] = useState("");
  const [targetWeightDraft, setTargetWeightDraft] = useState<string | null>(
    null
  );
  const [splitEditorOpen, setSplitEditorOpen] = useState(false);

  const essentials = prefs?.essentials ?? DEFAULT_ESSENTIALS;
  const mealStaples = prefs?.mealStaples ?? DEFAULT_MEAL_STAPLES;
  const weeklySplit = prefs?.weeklySplit ?? DEFAULT_WEEKLY_SPLIT;

  const displayedTargetWeight =
    targetWeightDraft !== null
      ? targetWeightDraft
      : prefs?.targetWeightKg !== null && prefs?.targetWeightKg !== undefined
        ? String(prefs.targetWeightKg)
        : "";

  const handleSaveTargetWeight = () => {
    if (targetWeightDraft === null) return;
    const trimmed = targetWeightDraft.trim();
    setTargetWeightDraft(null);
    if (!trimmed) {
      updatePrefs.mutate({ targetWeightKg: null });
      toast.success("Target weight cleared");
      return;
    }
    const num = Number(trimmed);
    if (!Number.isNaN(num) && num > 0 && num < 500) {
      updatePrefs.mutate({ targetWeightKg: num });
      toast.success("Target weight updated");
    }
  };

  const handleAddEssential = (e: React.FormEvent) => {
    e.preventDefault();
    const val = newEssential.trim();
    if (!val) return;
    if (essentials.some((item) => item.toLowerCase() === val.toLowerCase())) {
      toast.error("Already in essentials");
      return;
    }
    updatePrefs.mutate({ essentials: [...essentials, val] });
    setNewEssential("");
  };

  const handleRemoveEssential = (label: string) => {
    if (essentials.length <= 1) {
      toast.error("Keep at least 1 essential");
      return;
    }
    updatePrefs.mutate({
      essentials: essentials.filter((e) => e !== label),
    });
  };

  const handleAddStaple = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newStapleName.trim();
    if (!name) return;
    updatePrefs.mutate({
      mealStaples: [...mealStaples, { name, note: newStapleNote.trim() }],
    });
    setNewStapleName("");
    setNewStapleNote("");
  };

  const handleRemoveStaple = (idx: number) => {
    if (mealStaples.length <= 1) {
      toast.error("Keep at least 1 fuel staple");
      return;
    }
    updatePrefs.mutate({
      mealStaples: mealStaples.filter((_, i) => i !== idx),
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-32 animate-pulse rounded-2xl border border-[#27272A] bg-[#18181B]" />
        <div className="h-44 animate-pulse rounded-2xl border border-[#27272A] bg-[#18181B]" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <InstallPrompt variant="banner" />

      {/* Profile & Account Link */}
      <Link
        href="/profile"
        className="flex min-h-[56px] w-full items-center justify-between rounded-2xl border border-[#27272A] bg-[#18181B] p-4 transition-transform duration-100 active:scale-[0.98]"
      >
        <div className="flex items-center gap-2.5">
          <UserIcon className="h-4 w-4 text-indigo-400" />
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              Profile &amp; Account
            </h2>
            <p className="text-xs text-zinc-500">
              Display name, sign out, and delete account
            </p>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 text-zinc-500" />
      </Link>

      {/* Target Weight */}
      <section className="flex items-center justify-between gap-3 rounded-2xl border border-[#27272A] bg-[#18181B] p-4">
        <div className="flex items-center gap-2.5">
          <Scale className="h-4 w-4 text-amber-400" />
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              Target Weight
            </h2>
            <p className="text-xs text-zinc-500">
              Optional reference line on Gym chart
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Input
            type="number"
            step="0.1"
            inputMode="decimal"
            value={displayedTargetWeight}
            onFocus={() =>
              setTargetWeightDraft(
                prefs?.targetWeightKg !== null &&
                  prefs?.targetWeightKg !== undefined
                  ? String(prefs.targetWeightKg)
                  : ""
              )
            }
            onChange={(e) => setTargetWeightDraft(e.target.value)}
            onBlur={handleSaveTargetWeight}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
            placeholder="70.0"
            className="h-11 w-22 rounded-xl border-[#27272A] bg-[#09090B] text-right font-mono text-sm text-zinc-100 select-text"
          />
          <span className="font-mono text-xs text-zinc-400">kg</span>
        </div>
      </section>

      {/* Weekly Split Editor trigger */}
      <button
        type="button"
        onClick={() => setSplitEditorOpen(true)}
        className="flex min-h-[56px] w-full items-center justify-between rounded-2xl border border-[#27272A] bg-[#18181B] p-4 text-left transition-transform duration-100 active:scale-[0.98]"
      >
        <div className="flex items-center gap-2.5">
          <Dumbbell className="h-4 w-4 text-amber-400" />
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              Weekly Workout Split
            </h2>
            <p className="text-xs text-zinc-500">
              Customize Mon–Sun splits and starter weights
            </p>
          </div>
        </div>
        <Pencil className="h-4 w-4 text-zinc-400" />
      </button>

      {/* Daily Essentials */}
      <section className="space-y-3 rounded-2xl border border-[#27272A] bg-[#18181B] p-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-emerald-400" />
          <h2 className="text-sm font-semibold text-zinc-100">
            Daily Essentials
          </h2>
        </div>

        <form onSubmit={handleAddEssential} className="flex gap-2">
          <Input
            value={newEssential}
            onChange={(e) => setNewEssential(e.target.value)}
            placeholder="Add essential (e.g. Creatine)"
            className="h-11 flex-1 rounded-xl border-[#27272A] bg-[#09090B] text-sm text-zinc-100 select-text"
          />
          <Button
            type="submit"
            disabled={!newEssential.trim()}
            className="h-11 rounded-xl bg-emerald-500 px-3.5 text-zinc-950 hover:bg-emerald-400"
          >
            <Plus className="h-4 w-4" />
          </Button>
        </form>

        <div className="space-y-1.5">
          {essentials.map((label) => (
            <div
              key={label}
              className="flex min-h-[46px] items-center justify-between rounded-xl border border-[#27272A] bg-[#09090B] px-3.5"
            >
              <span className="text-sm text-zinc-200">{label}</span>
              <button
                type="button"
                onClick={() => handleRemoveEssential(label)}
                aria-label={`Remove ${label}`}
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-zinc-500 hover:text-red-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Meal Staples */}
      <section className="space-y-3 rounded-2xl border border-[#27272A] bg-[#18181B] p-4">
        <div className="flex items-center gap-2">
          <Utensils className="h-4 w-4 text-amber-400" />
          <h2 className="text-sm font-semibold text-zinc-100">
            One-Tap Meal Staples
          </h2>
        </div>

        <form onSubmit={handleAddStaple} className="space-y-2">
          <div className="flex gap-2">
            <Input
              value={newStapleName}
              onChange={(e) => setNewStapleName(e.target.value)}
              placeholder="Meal staple name"
              className="h-11 flex-1 rounded-xl border-[#27272A] bg-[#09090B] text-sm text-zinc-100 select-text"
            />
            <Button
              type="submit"
              disabled={!newStapleName.trim()}
              className="h-11 rounded-xl bg-amber-500 px-3.5 text-zinc-950 hover:bg-amber-400"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <Input
            value={newStapleNote}
            onChange={(e) => setNewStapleNote(e.target.value)}
            placeholder="Optional note (e.g. Breakfast)"
            className="h-10 rounded-xl border-[#27272A] bg-[#09090B] text-xs text-zinc-100 select-text"
          />
        </form>

        <div className="space-y-1.5">
          {mealStaples.map((staple, idx) => (
            <div
              key={`${staple.name}-${idx}`}
              className="flex min-h-[46px] items-center justify-between rounded-xl border border-[#27272A] bg-[#09090B] px-3.5"
            >
              <div>
                <p className="text-sm text-zinc-200">{staple.name}</p>
                {staple.note && (
                  <p className="font-mono text-[10px] text-zinc-500">
                    {staple.note}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleRemoveStaple(idx)}
                aria-label={`Remove ${staple.name}`}
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-zinc-500 hover:text-red-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      <WeeklySplitEditorSheet
        open={splitEditorOpen}
        onOpenChange={setSplitEditorOpen}
        weeklySplit={weeklySplit}
        onSaveSplit={(nextSplit) =>
          updatePrefs.mutateAsync({ weeklySplit: nextSplit })
        }
      />
    </div>
  );
}
