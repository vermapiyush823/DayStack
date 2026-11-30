"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  Folder,
  FolderPlus,
  Layers,
  Pencil,
  Repeat,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  getLocalTodayDate,
  useCreateStudyTrack,
  useDeleteStudyTrack,
  useStudyItems,
  useUpdateStudyTrack,
  type StudyItemDTO,
  type StudyTrackDTO,
} from "@/hooks/useStudyItems";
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
import { BulkImportModal } from "./BulkImportModal";
import { StudyHeatmap } from "./StudyHeatmap";
import { StudyInlineAddBar } from "./StudyInlineAddBar";
import { StudyItemRow } from "./StudyItemRow";
import { StudyNotesSheet } from "./StudyNotesSheet";
import {
  TRACK_COLOR_PRESETS,
  getTrackForItem,
  isItemDueForRevision,
  isItemInTodayQueue,
} from "./study-helpers";

type StudySubTab = "today" | "revisions" | "backlog" | "completed";

export function StudyWorkspace() {
  const { data, isLoading } = useStudyItems();
  const createTrack = useCreateStudyTrack();
  const updateTrack = useUpdateStudyTrack();
  const deleteTrack = useDeleteStudyTrack();

  const [activeTab, setActiveTab] = useState<StudySubTab>("today");
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);

  // Track dialog state (Create or Edit)
  const [trackModalOpen, setTrackModalOpen] = useState(false);
  const [editingTrack, setEditingTrack] = useState<StudyTrackDTO | null>(null);
  const [trackName, setTrackName] = useState("");
  const [trackColor, setTrackColor] = useState<string>(TRACK_COLOR_PRESETS[0]);

  // Backlog track filter ("all" | "uncategorized" | trackId)
  const [backlogFilter, setBacklogFilter] = useState<string>("all");
  // Completed archive search
  const [completedSearch, setCompletedSearch] = useState("");

  const items = useMemo(() => data?.items ?? [], [data?.items]);
  const tracks = useMemo(() => data?.tracks ?? [], [data?.tracks]);
  const heatmap = useMemo(() => data?.heatmap ?? {}, [data?.heatmap]);
  const localToday = data?.today || getLocalTodayDate();

  const tracksMap = useMemo(
    () => new Map(tracks.map((t) => [t._id, t])),
    [tracks]
  );

  const selectedItem = useMemo(
    () => items.find((i) => i._id === selectedItemId) ?? null,
    [items, selectedItemId]
  );

  // Sub-tab datasets
  const todayItems = useMemo(
    () => items.filter((item) => isItemInTodayQueue(item, localToday)),
    [items, localToday]
  );

  const completedTodayItems = useMemo(
    () =>
      items.filter(
        (item) =>
          (item.status ?? "backlog") === "done" &&
          item.completedDate === localToday
      ),
    [items, localToday]
  );

  const revisionsDueItems = useMemo(
    () => items.filter((item) => isItemDueForRevision(item, localToday)),
    [items, localToday]
  );

  const upcomingRevisionItems = useMemo(
    () =>
      items
        .filter(
          (item) =>
            Boolean(item.spacedRepetition) &&
            (item.status ?? "backlog") !== "done" &&
            !isItemDueForRevision(item, localToday)
        )
        .sort((a, b) =>
          (a.nextReviewDate ?? localToday).localeCompare(
            b.nextReviewDate ?? localToday
          )
        ),
    [items, localToday]
  );

  const backlogItems = useMemo(
    () => items.filter((item) => (item.status ?? "backlog") === "backlog"),
    [items]
  );

  const filteredBacklogItems = useMemo(() => {
    if (backlogFilter === "all") return backlogItems;
    if (backlogFilter === "uncategorized") {
      return backlogItems.filter((i) => !i.trackId);
    }
    return backlogItems.filter((i) => i.trackId === backlogFilter);
  }, [backlogItems, backlogFilter]);

  const completedItems = useMemo(() => {
    const query = completedSearch.trim().toLowerCase();
    return items
      .filter((item) => (item.status ?? "backlog") === "done")
      .filter((item) => {
        if (!query) return true;
        const trackNameMatch =
          getTrackForItem(item, tracksMap)?.name.toLowerCase() ?? "";
        return (
          item.title.toLowerCase().includes(query) ||
          (item.notes ?? "").toLowerCase().includes(query) ||
          trackNameMatch.includes(query)
        );
      })
      .sort((a, b) =>
        (b.completedDate ?? "").localeCompare(a.completedDate ?? "")
      );
  }, [items, completedSearch, tracksMap]);

  // Track progress stats
  const trackStats = useMemo(() => {
    return tracks.map((track) => {
      const trackItems = items.filter((i) => i.trackId === track._id);
      const doneCount = trackItems.filter(
        (i) => (i.status ?? "backlog") === "done"
      ).length;
      const backlogCount = trackItems.filter(
        (i) => (i.status ?? "backlog") === "backlog"
      ).length;
      const pct =
        trackItems.length > 0
          ? Math.round((doneCount / trackItems.length) * 100)
          : 0;
      return {
        track,
        total: trackItems.length,
        done: doneCount,
        backlog: backlogCount,
        pct,
      };
    });
  }, [tracks, items]);

  const uncategorizedStats = useMemo(() => {
    const uncat = items.filter((i) => !i.trackId);
    const done = uncat.filter((i) => (i.status ?? "backlog") === "done").length;
    const backlog = uncat.filter(
      (i) => (i.status ?? "backlog") === "backlog"
    ).length;
    return { total: uncat.length, done, backlog };
  }, [items]);

  const openCreateTrack = () => {
    setEditingTrack(null);
    setTrackName("");
    setTrackColor(TRACK_COLOR_PRESETS[0]);
    setTrackModalOpen(true);
  };

  const openEditTrack = (track: StudyTrackDTO) => {
    setEditingTrack(track);
    setTrackName(track.name);
    setTrackColor(track.color || TRACK_COLOR_PRESETS[0]);
    setTrackModalOpen(true);
  };

  const handleSaveTrack = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = trackName.trim();
    if (!trimmed) return;

    if (editingTrack) {
      updateTrack.mutate({
        id: editingTrack._id,
        data: { name: trimmed, color: trackColor },
      });
    } else {
      createTrack.mutate({ name: trimmed, color: trackColor });
    }
    setTrackModalOpen(false);
  };

  const tabs: {
    id: StudySubTab;
    label: string;
    count: number;
    icon: typeof CalendarCheck;
  }[] = [
    {
      id: "today",
      label: "Today",
      count: todayItems.length,
      icon: CalendarCheck,
    },
    {
      id: "revisions",
      label: "Revisions Due",
      count: revisionsDueItems.length,
      icon: Repeat,
    },
    {
      id: "backlog",
      label: "Tracks & Backlog",
      count: backlogItems.length,
      icon: Layers,
    },
    {
      id: "completed",
      label: "Completed",
      count: items.filter((i) => (i.status ?? "backlog") === "done").length,
      icon: CheckCircle2,
    },
  ];

  const handleSelectItem = (item: StudyItemDTO) => {
    setSelectedItemId(item._id);
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--pillar-study)]" />
            <h1 className="text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">
              Study Workspace
            </h1>
          </div>
          <p className="text-sm text-zinc-400">
            Daily focus queue, structured learning tracks, markdown notes, and
            active recall.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge
            variant="outline"
            className="border-[#27272A] bg-[#18181B] font-mono text-xs text-zinc-300"
          >
            {localToday}
          </Badge>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={openCreateTrack}
            className="gap-1.5 border-[#27272A] bg-[#18181B] text-xs text-zinc-200 hover:bg-zinc-800"
          >
            <FolderPlus className="h-3.5 w-3.5 text-emerald-400" />
            New Track
          </Button>
        </div>
      </div>

      {/* Sticky Frictionless Quick-Add Bar */}
      <StudyInlineAddBar
        tracks={tracks}
        defaultToday={activeTab !== "backlog"}
        defaultTrackId={
          backlogFilter !== "all" && backlogFilter !== "uncategorized"
            ? backlogFilter
            : null
        }
        onOpenBulkImport={() => setBulkOpen(true)}
      />

      {/* Main Grid: Sub-tabs Workspace + Heatmap Sidebar */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_340px]">
        {/* Left Primary Column */}
        <div className="space-y-4">
          {/* 4 Sub-Tabs with Live Badge Counts */}
          <div
            role="tablist"
            aria-label="Study Views"
            className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#27272A] bg-[#18181B] p-1.5"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={isSelected}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "inline-flex flex-1 min-w-[120px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors",
                    isSelected
                      ? "bg-[#09090B] text-zinc-50 border border-[#27272A] shadow-sm"
                      : "text-zinc-400 border border-transparent hover:text-zinc-200 hover:bg-zinc-800/40"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-3.5 w-3.5",
                      isSelected ? "text-emerald-400" : "text-zinc-500"
                    )}
                  />
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 font-mono text-[10px]",
                      isSelected
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-zinc-800 text-zinc-400"
                    )}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          {isLoading ? (
            <div className="space-y-2.5">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-16 animate-pulse rounded-xl border border-[#27272A] bg-[#18181B]"
                />
              ))}
            </div>
          ) : (
            <>
              {/* TAB 1: TODAY */}
              {activeTab === "today" && (
                <div className="space-y-4">
                  <Card className="border border-[#27272A] bg-[#18181B] ring-0">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 text-sm font-medium text-zinc-100">
                        <BookOpen className="h-4 w-4 text-emerald-400" />
                        Today&apos;s Study &amp; Due Revisions
                      </CardTitle>
                      <CardDescription className="text-xs text-zinc-400">
                        Check off one-time tasks or run active recall on due
                        spaced-repetition topics. Click any row to open notes.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {todayItems.length === 0 ? (
                        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#27272A] bg-[#09090B]/60 px-4 py-10 text-center">
                          <Sparkles className="mb-2 h-5 w-5 text-emerald-400/80" />
                          <p className="text-sm font-medium text-zinc-200">
                            Today&apos;s queue is clear
                          </p>
                          <p className="mt-1 text-xs text-zinc-500">
                            Add a topic above or pull items from Tracks &amp;
                            Backlog.
                          </p>
                        </div>
                      ) : (
                        todayItems.map((item) => (
                          <StudyItemRow
                            key={item._id}
                            item={item}
                            track={getTrackForItem(item, tracksMap)}
                            localToday={localToday}
                            onSelect={handleSelectItem}
                          />
                        ))
                      )}
                    </CardContent>
                  </Card>

                  {completedTodayItems.length > 0 && (
                    <Card className="border border-[#27272A] bg-[#18181B]/70 ring-0">
                      <CardHeader className="pb-2">
                        <CardTitle className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-zinc-400">
                          <span>Completed Today</span>
                          <span className="font-mono text-emerald-400">
                            {completedTodayItems.length}
                          </span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        {completedTodayItems.map((item) => (
                          <StudyItemRow
                            key={item._id}
                            item={item}
                            track={getTrackForItem(item, tracksMap)}
                            localToday={localToday}
                            onSelect={handleSelectItem}
                          />
                        ))}
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* TAB 2: REVISIONS DUE */}
              {activeTab === "revisions" && (
                <div className="space-y-4">
                  <Card className="border border-[#27272A] bg-[#18181B] ring-0">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 text-sm font-medium text-zinc-100">
                        <Repeat className="h-4 w-4 text-teal-400" />
                        Active Recall Queue
                      </CardTitle>
                      <CardDescription className="text-xs text-zinc-400">
                        Spaced-repetition items due today or overdue. Reveal notes
                        after testing your recall.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {revisionsDueItems.length === 0 ? (
                        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#27272A] bg-[#09090B]/60 px-4 py-10 text-center">
                          <Sparkles className="mb-2 h-5 w-5 text-emerald-400/80" />
                          <p className="text-sm font-medium text-zinc-200">
                            No revisions due right now
                          </p>
                          <p className="mt-1 text-xs text-zinc-500">
                            Enable Spaced Repetition on any study item to queue
                            periodic active recall.
                          </p>
                        </div>
                      ) : (
                        revisionsDueItems.map((item) => (
                          <StudyItemRow
                            key={item._id}
                            item={item}
                            track={getTrackForItem(item, tracksMap)}
                            localToday={localToday}
                            onSelect={handleSelectItem}
                          />
                        ))
                      )}
                    </CardContent>
                  </Card>

                  {upcomingRevisionItems.length > 0 && (
                    <Card className="border border-[#27272A] bg-[#18181B]/70 ring-0">
                      <CardHeader className="pb-2">
                        <CardTitle className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-zinc-400">
                          <span>Upcoming Scheduled Reviews</span>
                          <span className="font-mono text-zinc-400">
                            {upcomingRevisionItems.length}
                          </span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        {upcomingRevisionItems.map((item) => (
                          <div
                            key={item._id}
                            onClick={() => handleSelectItem(item)}
                            className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-[#27272A] bg-[#09090B]/60 px-3 py-2 text-xs hover:border-zinc-700"
                          >
                            <span className="truncate font-medium text-zinc-200">
                              {item.title}
                            </span>
                            <span className="shrink-0 font-mono text-[11px] text-zinc-400">
                              Due {item.nextReviewDate ?? localToday}
                            </span>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* TAB 3: TRACKS & BACKLOG */}
              {activeTab === "backlog" && (
                <div className="space-y-4">
                  {/* Track Cards */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        Learning Tracks
                      </h2>
                      <div className="flex items-center gap-2">
                        {backlogFilter !== "all" && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={() => setBacklogFilter("all")}
                            className="text-xs text-emerald-400 hover:bg-zinc-800"
                          >
                            Show All Backlog
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={openCreateTrack}
                          className="gap-1 border-[#27272A] bg-[#18181B] text-xs text-zinc-200 hover:bg-zinc-800"
                        >
                          <FolderPlus className="h-3 w-3 text-emerald-400" />
                          New Track
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {trackStats.map(({ track, total, done, backlog, pct }) => {
                        const isSelected = backlogFilter === track._id;
                        return (
                          <div
                            key={track._id}
                            onClick={() =>
                              setBacklogFilter((prev) =>
                                prev === track._id ? "all" : track._id
                              )
                            }
                            className={cn(
                              "group cursor-pointer rounded-xl border p-3.5 transition-colors",
                              isSelected
                                ? "border-emerald-500/60 bg-emerald-500/5"
                                : "border-[#27272A] bg-[#18181B] hover:border-zinc-700"
                            )}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex min-w-0 items-center gap-2">
                                <span
                                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                                  style={{ backgroundColor: track.color }}
                                />
                                <p className="truncate text-sm font-medium text-zinc-100">
                                  {track.name}
                                </p>
                              </div>
                              <div
                                className="flex items-center gap-1"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={() => openEditTrack(track)}
                                  aria-label={`Edit ${track.name}`}
                                  className="rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (backlogFilter === track._id) {
                                      setBacklogFilter("all");
                                    }
                                    deleteTrack.mutate(track._id);
                                  }}
                                  aria-label={`Delete ${track.name}`}
                                  className="rounded p-1 text-zinc-500 hover:bg-rose-500/10 hover:text-rose-400"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </div>

                            <div className="mt-3 space-y-1.5">
                              <div className="flex items-center justify-between font-mono text-[11px] text-zinc-400">
                                <span>
                                  {done}/{total} done
                                </span>
                                <span>{backlog} in backlog</span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                                <div
                                  className="h-full rounded-full bg-emerald-500 transition-all"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      {/* Uncategorized Group Card */}
                      <div
                        onClick={() =>
                          setBacklogFilter((prev) =>
                            prev === "uncategorized" ? "all" : "uncategorized"
                          )
                        }
                        className={cn(
                          "cursor-pointer rounded-xl border p-3.5 transition-colors",
                          backlogFilter === "uncategorized"
                            ? "border-emerald-500/60 bg-emerald-500/5"
                            : "border-[#27272A] bg-[#18181B] hover:border-zinc-700"
                        )}
                      >
                        <div className="flex items-center gap-2">
                          <Folder className="h-3.5 w-3.5 text-zinc-400" />
                          <p className="truncate text-sm font-medium text-zinc-200">
                            Uncategorized
                          </p>
                        </div>
                        <div className="mt-3 space-y-1.5">
                          <div className="flex items-center justify-between font-mono text-[11px] text-zinc-400">
                            <span>
                              {uncategorizedStats.done}/
                              {uncategorizedStats.total} done
                            </span>
                            <span>{uncategorizedStats.backlog} in backlog</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                            <div
                              className="h-full rounded-full bg-emerald-500 transition-all"
                              style={{
                                width: `${
                                  uncategorizedStats.total > 0
                                    ? Math.round(
                                        (uncategorizedStats.done /
                                          uncategorizedStats.total) *
                                          100
                                      )
                                    : 0
                                }%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Backlog List */}
                  <Card className="border border-[#27272A] bg-[#18181B] ring-0">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between gap-2">
                        <CardTitle className="text-sm font-medium text-zinc-100">
                          {backlogFilter === "all"
                            ? "All Backlog Items"
                            : backlogFilter === "uncategorized"
                              ? "Uncategorized Backlog"
                              : `${tracksMap.get(backlogFilter)?.name ?? "Track"} Backlog`}
                        </CardTitle>
                        <span className="font-mono text-xs text-zinc-400">
                          {filteredBacklogItems.length} item
                          {filteredBacklogItems.length === 1 ? "" : "s"}
                        </span>
                      </div>
                      <CardDescription className="text-xs text-zinc-400">
                        Click &ldquo;Add to Today&rdquo; to schedule an item, or
                        check it off directly.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {filteredBacklogItems.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-[#27272A] bg-[#09090B]/60 px-4 py-8 text-center text-xs text-zinc-500">
                          No backlog items in this group. Add items above or use
                          Bulk Import.
                        </div>
                      ) : (
                        filteredBacklogItems.map((item) => (
                          <StudyItemRow
                            key={item._id}
                            item={item}
                            track={getTrackForItem(item, tracksMap)}
                            localToday={localToday}
                            onSelect={handleSelectItem}
                            showAddToToday
                          />
                        ))
                      )}
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* TAB 4: COMPLETED */}
              {activeTab === "completed" && (
                <Card className="border border-[#27272A] bg-[#18181B] ring-0">
                  <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <CardTitle className="flex items-center gap-2 text-sm font-medium text-zinc-100">
                          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                          Completed Archive
                        </CardTitle>
                        <CardDescription className="text-xs text-zinc-400">
                          Click any completed item to inspect or edit saved
                          notes.
                        </CardDescription>
                      </div>
                      <div className="relative w-full sm:w-64">
                        <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-zinc-500" />
                        <Input
                          value={completedSearch}
                          onChange={(e) => setCompletedSearch(e.target.value)}
                          placeholder="Search archive..."
                          className="h-8 border-[#27272A] bg-[#09090B] pl-8 text-xs text-zinc-100"
                        />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {completedItems.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-[#27272A] bg-[#09090B]/60 px-4 py-8 text-center text-xs text-zinc-500">
                        {completedSearch
                          ? "No completed items match your search."
                          : "Completed study items will appear here."}
                      </div>
                    ) : (
                      completedItems.map((item) => (
                        <StudyItemRow
                          key={item._id}
                          item={item}
                          track={getTrackForItem(item, tracksMap)}
                          localToday={localToday}
                          onSelect={handleSelectItem}
                          showCompletedDate
                        />
                      ))
                    )}
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>

        {/* Right Sidebar: 12-Week Heatmap */}
        <div className="space-y-4">
          <StudyHeatmap heatmap={heatmap} />
        </div>
      </div>

      {/* Create / Edit Track Modal */}
      <Dialog open={trackModalOpen} onOpenChange={setTrackModalOpen}>
        <DialogContent className="border border-[#27272A] bg-[#18181B] text-zinc-100 sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-zinc-50">
              {editingTrack ? "Edit Study Track" : "Create Study Track"}
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400">
              Group related concepts, problems, and resources under one track.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveTrack} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="track-name" className="text-xs text-zinc-300">
                Track Name
              </Label>
              <Input
                id="track-name"
                required
                value={trackName}
                onChange={(e) => setTrackName(e.target.value)}
                placeholder="e.g., System Design, DSA, Backend"
                className="border-[#27272A] bg-[#09090B] text-sm text-zinc-100"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs text-zinc-300">Accent Color</Label>
              <div className="flex flex-wrap items-center gap-2">
                {TRACK_COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTrackColor(preset)}
                    aria-label={`Select color ${preset}`}
                    className={cn(
                      "h-7 w-7 rounded-full border-2 transition-transform",
                      trackColor === preset
                        ? "scale-110 border-white"
                        : "border-transparent opacity-80 hover:opacity-100"
                    )}
                    style={{ backgroundColor: preset }}
                  />
                ))}
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={() => setTrackModalOpen(false)}
                className="text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-emerald-500 font-medium text-zinc-950 hover:bg-emerald-400"
              >
                {editingTrack ? "Save Track" : "Create Track"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Bulk Import Modal */}
      <BulkImportModal
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        tracks={tracks}
        defaultTrackId={
          backlogFilter !== "all" && backlogFilter !== "uncategorized"
            ? backlogFilter
            : null
        }
      />

      {/* Slide-Over Study Notes Drawer */}
      <StudyNotesSheet
        item={selectedItem}
        tracks={tracks}
        open={Boolean(selectedItem)}
        onOpenChange={(open) => {
          if (!open) setSelectedItemId(null);
        }}
      />
    </div>
  );
}
