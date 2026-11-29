"use client";

import { useMemo, useState } from "react";
import { format } from "date-fns";
import {
  BookOpen,
  Briefcase,
  CornerDownLeft,
  Flame,
  Scale,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useDailyLog, useUpsertDailyLog } from "@/hooks/useDailyLog";
import { useCreateStudyItem } from "@/hooks/useStudyItems";
import { useCreateWorkTask } from "@/hooks/useWorkTasks";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface QuickAddModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type ParsedQuickAdd =
  | { kind: "work"; title: string }
  | { kind: "study"; title: string; category: string }
  | { kind: "weight"; weightKg: number | null; raw: string }
  | {
      kind: "meal";
      name: string;
      calories: number;
      protein: number;
      valid: boolean;
    };

function parseQuickAddInput(rawInput: string): ParsedQuickAdd {
  const trimmed = rawInput.trim();
  const lower = trimmed.toLowerCase();

  if (lower.startsWith("s:")) {
    const body = trimmed.slice(2).trim();
    const hashtagMatch = body.match(/#([A-Za-z0-9_-]+)/);
    const category = hashtagMatch ? hashtagMatch[1] : "General";
    const title = body.replace(/#([A-Za-z0-9_-]+)/g, "").trim();
    return { kind: "study", title, category };
  }

  if (lower.startsWith("f:")) {
    const body = trimmed.slice(2).trim();
    const match = body.match(/(\d+(?:\.\d+)?)\s*(?:kg)?/i);
    const weightKg = match ? Number(match[1]) : null;
    return {
      kind: "weight",
      weightKg:
        weightKg !== null && !Number.isNaN(weightKg) && weightKg > 0
          ? weightKg
          : null,
      raw: body,
    };
  }

  if (lower.startsWith("m:")) {
    const body = trimmed.slice(2).trim();
    const match = body.match(
      /^(.*?)\s+(\d+(?:\.\d+)?)\s*(?:kcal|cal)?\s+(\d+(?:\.\d+)?)\s*g?$/i
    );
    if (match && match[1].trim()) {
      return {
        kind: "meal",
        name: match[1].trim(),
        calories: Math.round(Number(match[2])),
        protein: Math.round(Number(match[3])),
        valid: true,
      };
    }
    return {
      kind: "meal",
      name: body,
      calories: 0,
      protein: 0,
      valid: false,
    };
  }

  const workTitle = lower.startsWith("w:")
    ? trimmed.slice(2).trim()
    : trimmed;
  return { kind: "work", title: workTitle };
}

const PREFIX_HINTS = [
  {
    prefix: "w:",
    label: "Work Task",
    example: "w: Finalize Q4 roadmap",
    colorClass: "border-indigo-500/40 bg-indigo-500/10 text-indigo-300",
  },
  {
    prefix: "s:",
    label: "Study Topic",
    example: "s: Raft Consensus #SystemDesign",
    colorClass: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  },
  {
    prefix: "f:",
    label: "Body Weight",
    example: "f: 72.4kg",
    colorClass: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  },
  {
    prefix: "m:",
    label: "Quick Meal",
    example: "m: Whey Oats 420 35",
    colorClass: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  },
];

export function QuickAddModal({ open, onOpenChange }: QuickAddModalProps) {
  const todayIso = format(new Date(), "yyyy-MM-dd");
  const createWorkTask = useCreateWorkTask(todayIso);
  const createStudyItem = useCreateStudyItem();
  const { data: dailyLogData } = useDailyLog(todayIso);
  const upsertDailyLog = useUpsertDailyLog(todayIso);

  const [value, setValue] = useState("");
  const parsed = useMemo(() => parseQuickAddInput(value), [value]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!value.trim()) return;

    if (parsed.kind === "work") {
      if (!parsed.title) {
        toast.warning("Enter a task title after w:");
        return;
      }
      createWorkTask.mutate({ title: parsed.title });
      toast.success(`Added Work task: ${parsed.title}`);
    } else if (parsed.kind === "study") {
      if (!parsed.title) {
        toast.warning("Enter a study topic title after s:");
        return;
      }
      createStudyItem.mutate({
        title: parsed.title,
        category: parsed.category,
      });
      toast.success(
        `Queued Study topic: ${parsed.title} (#${parsed.category})`
      );
    } else if (parsed.kind === "weight") {
      if (!parsed.weightKg) {
        toast.warning("Use format f: 72.4kg");
        return;
      }
      upsertDailyLog.mutate({ bodyWeightKg: parsed.weightKg });
      toast.success(`Logged body weight: ${parsed.weightKg}kg`);
    } else if (parsed.kind === "meal") {
      if (!parsed.valid) {
        toast.warning("Use format m: Meal Name 450 35");
        return;
      }
      const existingMeals = dailyLogData?.log.meals ?? [];
      upsertDailyLog.mutate({
        meals: [
          ...existingMeals,
          {
            name: parsed.name,
            calories: parsed.calories,
            protein: parsed.protein,
          },
        ],
      });
      toast.success(
        `Logged meal: ${parsed.name} (${parsed.calories} kcal, ${parsed.protein}g)`
      );
    }

    setValue("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="top-[22%] translate-y-0 overflow-hidden border border-[#27272A] bg-[#18181B] p-0 text-zinc-100 shadow-2xl sm:max-w-xl"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Global Quick-Add</DialogTitle>
          <DialogDescription>
            Quickly route a Work task, Study item, Weight entry, or Meal.
          </DialogDescription>
        </DialogHeader>

        <Command shouldFilter={false} className="bg-transparent p-0">
          <form onSubmit={handleSubmit}>
            <div className="flex items-center gap-2.5 border-b border-[#27272A] px-3.5 py-3">
              <Search className="h-4 w-4 shrink-0 text-zinc-500" />
              <input
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
                placeholder="Type a task or prefix (w:, s:, f:, m:)..."
                autoFocus
                className="w-full bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
              />
              <Button
                type="submit"
                size="xs"
                disabled={!value.trim()}
                className="shrink-0 gap-1 bg-zinc-50 text-zinc-950 hover:bg-zinc-200 disabled:opacity-30"
              >
                <span>Add</span>
                <CornerDownLeft className="h-3 w-3" />
              </Button>
            </div>
          </form>

          {/* Live Route Preview Chips */}
          <div className="flex flex-wrap items-center gap-2 border-b border-[#27272A] bg-[#09090B]/60 px-3.5 py-2.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Route:
            </span>

            {parsed.kind === "work" && (
              <Badge
                variant="outline"
                className="gap-1.5 border-indigo-500/40 bg-indigo-500/15 text-xs text-indigo-300"
              >
                <Briefcase className="h-3 w-3" />
                Work Task
                {parsed.title && (
                  <span className="max-w-[220px] truncate font-mono text-[11px] text-indigo-200">
                    · {parsed.title}
                  </span>
                )}
              </Badge>
            )}

            {parsed.kind === "study" && (
              <>
                <Badge
                  variant="outline"
                  className="gap-1.5 border-emerald-500/40 bg-emerald-500/15 text-xs text-emerald-300"
                >
                  <BookOpen className="h-3 w-3" />
                  Study Topic
                  {parsed.title && (
                    <span className="max-w-[180px] truncate font-mono text-[11px] text-emerald-200">
                      · {parsed.title}
                    </span>
                  )}
                </Badge>
                <Badge
                  variant="outline"
                  className="border-emerald-500/30 bg-[#18181B] font-mono text-[11px] text-emerald-300"
                >
                  #{parsed.category}
                </Badge>
              </>
            )}

            {parsed.kind === "weight" && (
              <Badge
                variant="outline"
                className="gap-1.5 border-amber-500/40 bg-amber-500/15 text-xs text-amber-300"
              >
                <Scale className="h-3 w-3" />
                Fitness Weight
                <span className="font-mono text-[11px] text-amber-200">
                  {parsed.weightKg
                    ? `· ${parsed.weightKg} kg`
                    : "· awaiting kg"}
                </span>
              </Badge>
            )}

            {parsed.kind === "meal" && (
              <Badge
                variant="outline"
                className="gap-1.5 border-amber-500/40 bg-amber-500/15 text-xs text-amber-300"
              >
                <Flame className="h-3 w-3" />
                Log Meal
                <span className="font-mono text-[11px] text-amber-200">
                  {parsed.valid
                    ? `· ${parsed.name} (${parsed.calories} kcal / ${parsed.protein}g)`
                    : "· <name> <cal> <protein>"}
                </span>
              </Badge>
            )}
          </div>

          <CommandList className="max-h-60 p-1.5">
            <CommandGroup
              heading="Quick Prefixes (click to insert)"
              className="text-zinc-400"
            >
              {PREFIX_HINTS.map((hint) => (
                <CommandItem
                  key={hint.prefix}
                  onSelect={() => setValue(`${hint.prefix} `)}
                  className="flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-xs text-zinc-300 hover:bg-zinc-800/80"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "rounded border px-1.5 py-0.5 font-mono text-[11px] font-medium",
                        hint.colorClass
                      )}
                    >
                      {hint.prefix}
                    </span>
                    <span className="font-medium text-zinc-200">
                      {hint.label}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-zinc-500">
                    {hint.example}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
