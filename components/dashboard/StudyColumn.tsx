"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BookOpen, Sparkles } from "lucide-react";
import { useDayStackShell } from "@/components/shell/AppShell";
import {
  getLocalTodayDate,
  useStudyItems,
  type StudyItemDTO,
} from "@/hooks/useStudyItems";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { BulkImportModal } from "@/components/study/BulkImportModal";
import { StudyHeatmap } from "@/components/study/StudyHeatmap";
import { StudyInlineAddBar } from "@/components/study/StudyInlineAddBar";
import { StudyItemRow } from "@/components/study/StudyItemRow";
import { StudyNotesSheet } from "@/components/study/StudyNotesSheet";
import {
  getTrackForItem,
  isItemInTodayQueue,
} from "@/components/study/study-helpers";

interface StudyColumnProps {
  todayIso: string;
}

export function StudyColumn({ todayIso }: StudyColumnProps) {
  const { contextMode } = useDayStackShell();
  const { data, isLoading } = useStudyItems();

  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);

  const items = useMemo(() => data?.items ?? [], [data?.items]);
  const tracks = useMemo(() => data?.tracks ?? [], [data?.tracks]);
  const heatmap = useMemo(() => data?.heatmap ?? {}, [data?.heatmap]);
  const localToday = data?.today ?? todayIso ?? getLocalTodayDate();

  const tracksMap = useMemo(
    () => new Map(tracks.map((t) => [t._id, t])),
    [tracks]
  );

  const selectedItem = useMemo(
    () => items.find((i) => i._id === selectedItemId) ?? null,
    [items, selectedItemId]
  );

  const allTodayItems = useMemo(
    () => items.filter((item) => isItemInTodayQueue(item, localToday)),
    [items, localToday]
  );

  // Context mode adaptation:
  // - crunch: only high-priority ('hard') or explicitly scheduled today items
  // - travel: prioritize items with notes/resources at top
  const todayItems = useMemo(() => {
    if (contextMode === "crunch") {
      return allTodayItems.filter(
        (item) =>
          (item.status ?? "backlog") === "today" || item.confidence === "hard"
      );
    }
    if (contextMode === "travel") {
      return [...allTodayItems].sort((a, b) => {
        const aPortable = Boolean(
          a.resourceUrl || a.notes || (a.links && a.links.length > 0)
        );
        const bPortable = Boolean(
          b.resourceUrl || b.notes || (b.links && b.links.length > 0)
        );
        if (aPortable === bPortable) return 0;
        return aPortable ? -1 : 1;
      });
    }
    return allTodayItems;
  }, [allTodayItems, contextMode]);

  const completedTodayItems = useMemo(
    () =>
      items.filter(
        (item) =>
          (item.status ?? "backlog") === "done" &&
          item.completedDate === localToday
      ),
    [items, localToday]
  );

  const backlogCount = useMemo(
    () => items.filter((item) => (item.status ?? "backlog") === "backlog").length,
    [items]
  );

  const trimmedByCrunch = allTodayItems.length - todayItems.length;

  const handleSelectItem = (item: StudyItemDTO) => {
    setSelectedItemId(item._id);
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
            {todayItems.length} Today
          </Badge>
          {contextMode === "crunch" && trimmedByCrunch > 0 && (
            <Badge
              variant="outline"
              className="border-indigo-500/30 bg-indigo-500/10 font-mono text-[10px] text-indigo-300"
            >
              -{trimmedByCrunch}
            </Badge>
          )}
        </div>

        <Link
          href="/study"
          className="inline-flex min-h-[44px] lg:min-h-0 lg:h-7 items-center gap-1 rounded-md border border-[#27272A] bg-[#18181B] px-2.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-zinc-50"
        >
          <span>Workspace</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-emerald-400" />
        </Link>
      </div>

      {/* Inline Quick-Add Bar */}
      <StudyInlineAddBar
        tracks={tracks}
        defaultToday
        compact
        onOpenBulkImport={() => setBulkOpen(true)}
      />

      {/* Today's Study & Due Revisions List */}
      <Card className="border border-[#27272A] bg-[#18181B] ring-0">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-zinc-100">
              <BookOpen className="h-4 w-4 text-[var(--pillar-study)]" />
              Today&apos;s Study &amp; Revisions
            </CardTitle>
            {backlogCount > 0 && (
              <Link
                href="/study"
                className="font-mono text-[11px] text-zinc-400 hover:text-emerald-300"
              >
                {backlogCount} in backlog
              </Link>
            )}
          </div>
          <CardDescription className="text-xs text-zinc-400">
            Tap checkbox to complete or Review for active recall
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
          ) : todayItems.length === 0 && completedTodayItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#27272A] bg-[#09090B]/60 px-4 py-7 text-center">
              <Sparkles className="mb-2 h-5 w-5 text-emerald-400/80" />
              <p className="text-sm font-medium text-zinc-200">
                All caught up for today
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Add a topic above or{" "}
                <Link
                  href="/study"
                  className="text-emerald-400 underline-offset-2 hover:underline"
                >
                  browse Tracks &amp; Backlog
                </Link>
                .
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {todayItems.map((item) => (
                <StudyItemRow
                  key={item._id}
                  item={item}
                  track={getTrackForItem(item, tracksMap)}
                  localToday={localToday}
                  onSelect={handleSelectItem}
                  portableHighlight={contextMode === "travel"}
                />
              ))}

              {completedTodayItems.length > 0 && (
                <div className="space-y-1.5 pt-2">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    Done Today ({completedTodayItems.length})
                  </p>
                  {completedTodayItems.map((item) => (
                    <StudyItemRow
                      key={item._id}
                      item={item}
                      track={getTrackForItem(item, tracksMap)}
                      localToday={localToday}
                      onSelect={handleSelectItem}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Fixed 12-Week Study Heatmap */}
      <StudyHeatmap heatmap={heatmap} />

      <BulkImportModal
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        tracks={tracks}
      />

      <StudyNotesSheet
        item={selectedItem}
        tracks={tracks}
        open={Boolean(selectedItem)}
        onOpenChange={(open) => {
          if (!open) setSelectedItemId(null);
        }}
      />
    </section>
  );
}
