"use client";

import { useState } from "react";
import {
  BookOpen,
  Check,
  ExternalLink,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useDayStackShell } from "@/components/shell/AppShell";
import {
  useCreateStudyItem,
  useDeleteStudyItem,
  useReviewStudyItem,
  useStudyItems,
  type StudyItemDTO,
} from "@/hooks/useStudyItems";
import type { StudyConfidence } from "@/models/StudyItem";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface StudyColumnProps {
  todayIso: string;
}

const CONFIDENCE_BADGE: Record<StudyConfidence, string> = {
  hard: "border-rose-500/30 bg-rose-500/10 text-rose-300",
  medium: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  easy: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  mastered: "border-teal-400/30 bg-teal-500/15 text-teal-200",
};

const REVIEW_CHOICES: {
  confidence: StudyConfidence;
  label: string;
  interval: string;
  btnClass: string;
}[] = [
  {
    confidence: "hard",
    label: "Hard",
    interval: "+1d",
    btnClass: "border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20",
  },
  {
    confidence: "medium",
    label: "Medium",
    interval: "+3d",
    btnClass: "border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20",
  },
  {
    confidence: "easy",
    label: "Easy",
    interval: "+7d",
    btnClass: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20",
  },
  {
    confidence: "mastered",
    label: "Mastered",
    interval: "+14d",
    btnClass: "border-teal-400/40 bg-teal-500/15 text-teal-200 hover:bg-teal-500/25",
  },
];

function getHeatmapColor(count: number): string {
  if (count === 0) return "bg-zinc-900 border border-zinc-800/80";
  if (count === 1) return "bg-emerald-950 border border-emerald-800/70";
  if (count === 2) return "bg-emerald-800 border border-emerald-700/70";
  if (count <= 4) return "bg-emerald-600 border border-emerald-500/60";
  return "bg-emerald-400 border border-emerald-300/60";
}

export function StudyColumn({ todayIso }: StudyColumnProps) {
  const { contextMode } = useDayStackShell();
  const { data, isLoading } = useStudyItems();
  const createItem = useCreateStudyItem();
  const deleteItem = useDeleteStudyItem();
  const reviewItem = useReviewStudyItem();

  const [activeReviewId, setActiveReviewId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("General");
  const [resourceUrl, setResourceUrl] = useState("");
  const [notes, setNotes] = useState("");

  const items = data?.items ?? [];
  const serverToday = data?.today ?? todayIso;
  const allDueItems = items.filter(
    (item) => (item.nextReviewDate ?? serverToday) <= serverToday
  );

  // Context mode adaptation:
  // - crunch: only high-priority ('hard') due items
  // - travel: prioritize items with notes/resources at top
  const dueItems =
    contextMode === "crunch"
      ? allDueItems.filter((item) => item.confidence === "hard")
      : contextMode === "travel"
        ? [...allDueItems].sort((a, b) => {
            const aPortable = Boolean(a.resourceUrl || a.notes);
            const bPortable = Boolean(b.resourceUrl || b.notes);
            if (aPortable === bPortable) return 0;
            return aPortable ? -1 : 1;
          })
        : allDueItems;

  const trimmedByCrunch = allDueItems.length - dueItems.length;
  const upcomingCount = items.length - allDueItems.length;
  const heatmap = data?.heatmap ?? [];

  // Group 84 days into 12 weekly columns of 7 days
  const weeks: { date: string; count: number }[][] = [];
  for (let i = 0; i < heatmap.length; i += 7) {
    weeks.push(heatmap.slice(i, i + 7));
  }

  const handleCreateTopic = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    createItem.mutate({
      title: trimmedTitle,
      category: category.trim() || "General",
      resourceUrl: resourceUrl.trim() || "",
      notes: notes.trim() || undefined,
    });

    setTitle("");
    setCategory("General");
    setResourceUrl("");
    setNotes("");
    setAddOpen(false);
  };

  const handleSelectReview = (
    item: StudyItemDTO,
    confidence: StudyConfidence
  ) => {
    setActiveReviewId(null);
    reviewItem.mutate({ id: item._id, confidence });
  };

  return (
    <section aria-label="Study Pillar" className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--pillar-study)]" />
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-200">
            Study
          </h2>
          <Badge
            variant="outline"
            className="border-emerald-500/30 bg-emerald-500/10 font-mono text-[11px] text-emerald-300"
          >
            {dueItems.length} Due
          </Badge>
          {contextMode === "crunch" && (
            <Badge
              variant="outline"
              className="border-indigo-500/30 bg-indigo-500/10 font-mono text-[10px] text-indigo-300"
            >
              Hard Only{trimmedByCrunch > 0 ? ` (-${trimmedByCrunch})` : ""}
            </Badge>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setAddOpen(true)}
          className="min-h-[44px] lg:min-h-0 lg:h-7 gap-1 border-[#27272A] bg-[#18181B] px-2.5 text-xs text-zinc-300 hover:bg-zinc-800 hover:text-zinc-50"
        >
          <Plus className="h-3.5 w-3.5 text-[var(--pillar-study)]" />
          <span>Add Topic</span>
        </Button>
      </div>

      {/* Due Today Spaced Repetition Queue */}
      <Card className="border border-[#27272A] bg-[#18181B] ring-0">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-zinc-100">
              <BookOpen className="h-4 w-4 text-[var(--pillar-study)]" />
              Due Today
            </CardTitle>
            {upcomingCount > 0 && (
              <span className="font-mono text-[11px] text-zinc-500">
                +{upcomingCount} scheduled later
              </span>
            )}
          </div>
          <CardDescription className="text-xs text-zinc-400">
            Tap checkmark to rate recall and advance spaced repetition
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-2.5">
          {isLoading ? (
            <div className="space-y-2">
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className="h-14 animate-pulse rounded-lg border border-[#27272A] bg-[#09090B]/60"
                />
              ))}
            </div>
          ) : dueItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#27272A] bg-[#09090B]/60 px-4 py-7 text-center">
              <Sparkles className="mb-2 h-5 w-5 text-emerald-400/80" />
              <p className="text-sm font-medium text-zinc-200">
                All caught up for today
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {items.length > 0
                  ? `${items.length} topic${items.length === 1 ? "" : "s"} queued in your deck.`
                  : "Add a topic to start building your spaced-repetition streak."}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {dueItems.map((item) => {
                const isPickingConfidence = activeReviewId === item._id;

                return (
                  <div
                    key={item._id}
                    className="group rounded-lg border border-[#27272A] bg-[#09090B]/70 p-2.5 transition-colors hover:border-zinc-700"
                  >
                    <div className="flex items-start gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveReviewId((prev) =>
                            prev === item._id ? null : item._id
                          )
                        }
                        aria-label={`Review ${item.title}`}
                        title="Review topic"
                        className={cn(
                          "mt-0.5 flex min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 lg:h-6 lg:w-6 shrink-0 items-center justify-center rounded-md border transition-colors",
                          isPickingConfidence
                            ? "border-emerald-500 bg-emerald-500 text-zinc-950"
                            : "border-zinc-700 bg-[#18181B] text-zinc-400 hover:border-emerald-400 hover:text-emerald-300"
                        )}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-sm font-medium text-zinc-100">
                            {item.title}
                          </p>
                          {item.resourceUrl && (
                            <a
                              href={item.resourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label="Open study resource"
                              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-zinc-400 hover:bg-zinc-800 hover:text-emerald-300"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-zinc-800/80 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                            {item.category}
                          </span>
                          <span
                            className={cn(
                              "rounded border px-1.5 py-0.5 font-mono text-[10px] capitalize",
                              CONFIDENCE_BADGE[item.confidence]
                            )}
                          >
                            {item.confidence}
                          </span>
                          {contextMode === "travel" &&
                            (item.resourceUrl || item.notes) && (
                              <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                                Portable
                              </span>
                            )}
                        </div>

                        {item.notes && (
                          <p className="line-clamp-2 text-xs text-zinc-500">
                            {item.notes}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => deleteItem.mutate(item)}
                        aria-label="Delete study topic"
                        className="flex min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 lg:h-7 lg:w-7 shrink-0 items-center justify-center rounded-md text-zinc-600 transition-colors hover:bg-rose-500/10 hover:text-rose-400 lg:opacity-0 lg:group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {/* Inline 4-button confidence picker */}
                    {isPickingConfidence && (
                      <div className="mt-2.5 grid grid-cols-2 gap-1.5 border-t border-[#27272A] pt-2.5 sm:grid-cols-4">
                        {REVIEW_CHOICES.map((choice) => (
                          <button
                            key={choice.confidence}
                            type="button"
                            onClick={() =>
                              handleSelectReview(item, choice.confidence)
                            }
                            className={cn(
                              "flex min-h-[44px] lg:min-h-0 flex-col items-center justify-center rounded-md border px-1.5 py-1.5 text-[11px] font-medium transition-colors",
                              choice.btnClass
                            )}
                          >
                            <span>{choice.label}</span>
                            <span className="font-mono text-[10px] opacity-80">
                              {choice.interval}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 12-Week Consistency Heatmap */}
      <Card className="border border-[#27272A] bg-[#18181B] ring-0">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium text-zinc-100">
              12-Week Consistency
            </CardTitle>
            <span className="font-mono text-[11px] text-zinc-400">
              {heatmap.reduce((sum, cell) => sum + cell.count, 0)} reviews
            </span>
          </div>
          <CardDescription className="text-xs text-zinc-400">
            Daily spaced-repetition completions (last 84 days)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5">
          <div className="grid grid-cols-12 gap-1">
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="grid grid-rows-7 gap-1">
                {week.map((cell) => (
                  <Tooltip key={cell.date}>
                    <TooltipTrigger asChild>
                      <div
                        className={cn(
                          "aspect-square w-full rounded-[3px] transition-colors",
                          getHeatmapColor(cell.count)
                        )}
                      />
                    </TooltipTrigger>
                    <TooltipContent side="top" className="font-mono text-[11px]">
                      {cell.date}: {cell.count} review
                      {cell.count === 1 ? "" : "s"}
                    </TooltipContent>
                  </Tooltip>
                ))}
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-1.5 text-[10px] font-mono text-zinc-500">
            <span>Less</span>
            <span className="h-2.5 w-2.5 rounded-[2px] bg-zinc-900 border border-zinc-800" />
            <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-950 border border-emerald-800" />
            <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-800" />
            <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-600" />
            <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-400" />
            <span>More</span>
          </div>
        </CardContent>
      </Card>

      {/* Add Study Topic Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="border border-[#27272A] bg-[#18181B] text-zinc-100 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-zinc-50">
              Add Study Topic
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              New topics enter today&apos;s review queue immediately.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateTopic} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="study-title" className="text-xs text-zinc-300">
                Topic Title
              </Label>
              <Input
                id="study-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Consistent Hashing & Virtual Nodes"
                className="border-[#27272A] bg-[#09090B] text-sm text-zinc-100"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label
                  htmlFor="study-category"
                  className="text-xs text-zinc-300"
                >
                  Category
                </Label>
                <Input
                  id="study-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="System Design"
                  className="border-[#27272A] bg-[#09090B] text-sm text-zinc-100"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="study-url" className="text-xs text-zinc-300">
                  Resource URL (optional)
                </Label>
                <Input
                  id="study-url"
                  type="url"
                  value={resourceUrl}
                  onChange={(e) => setResourceUrl(e.target.value)}
                  placeholder="https://..."
                  className="border-[#27272A] bg-[#09090B] text-sm text-zinc-100"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="study-notes" className="text-xs text-zinc-300">
                Notes (optional)
              </Label>
              <Textarea
                id="study-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Key takeaways or recall prompts..."
                className="border-[#27272A] bg-[#09090B] text-sm text-zinc-100"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setAddOpen(false)}
                className="text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-emerald-500 text-zinc-950 font-medium hover:bg-emerald-400"
              >
                Save Topic
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
