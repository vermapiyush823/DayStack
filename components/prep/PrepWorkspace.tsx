"use client";

import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import {
  Check,
  ChevronRight,
  ExternalLink,
  ListPlus,
  Pencil,
  Pin,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { triggerHaptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import { STUDY_ITEM_TYPES, type StudyItemType } from "@/lib/study-utils";
import {
  useBulkCreateStudyItems,
  useCreateStudyItem,
  useCreateStudyTrack,
  useDeleteStudyItem,
  useDeleteStudyTrack,
  useStudyItems,
  useUpdateStudyItem,
  useUpdateStudyTrack,
  type StudyItemDTO,
  type StudyTrackDTO,
} from "@/hooks/useStudyItems";
import { useDayStackShell } from "@/components/shell/AppShell";
import { MarkdownPreview } from "@/components/study/MarkdownPreview";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PrepHeatmap } from "./PrepHeatmap";

const TRACK_COLORS = [
  "#10B981",
  "#34D399",
  "#6366F1",
  "#F59E0B",
  "#38BDF8",
  "#F43F5E",
];

function formatHref(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function PrepWorkspace() {
  const localToday = format(new Date(), "yyyy-MM-dd");
  const { setActiveTrackId, setHeaderOverride } = useDayStackShell();

  const { data, isLoading } = useStudyItems();
  const createItem = useCreateStudyItem();
  const bulkCreateItems = useBulkCreateStudyItems();
  const updateItem = useUpdateStudyItem();
  const deleteItem = useDeleteStudyItem();
  const createTrack = useCreateStudyTrack();
  const updateTrack = useUpdateStudyTrack();
  const deleteTrack = useDeleteStudyTrack();

  const [selectedTrackKey, setSelectedTrackKey] = useState<string | null>(null);
  const [quickTitle, setQuickTitle] = useState("");

  // Track create/edit sheet
  const [trackSheetOpen, setTrackSheetOpen] = useState(false);
  const [editingTrack, setEditingTrack] = useState<StudyTrackDTO | null>(null);
  const [trackName, setTrackName] = useState("");
  const [trackColor, setTrackColor] = useState("#10B981");

  // Bulk paste sheet inside drill-down
  const [bulkSheetOpen, setBulkSheetOpen] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [bulkType, setBulkType] = useState<StudyItemType>("concept");

  // Item Notes & Link full-height sheet
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [itemTitle, setItemTitle] = useState("");
  const [itemType, setItemType] = useState<StudyItemType>("concept");
  const [itemTrackId, setItemTrackId] = useState<string>("");
  const [itemLink, setItemLink] = useState("");
  const [itemNotes, setItemNotes] = useState("");
  const [notesMode, setNotesMode] = useState<"edit" | "preview">("edit");

  const tracks = useMemo(() => data?.tracks ?? [], [data?.tracks]);
  const items = useMemo(() => data?.items ?? [], [data?.items]);
  const heatmap = data?.heatmap ?? {};

  const selectedTrack = useMemo(
    () =>
      selectedTrackKey && selectedTrackKey !== "uncategorized"
        ? (tracks.find((t) => t._id === selectedTrackKey) ?? null)
        : null,
    [tracks, selectedTrackKey]
  );

  const uncategorizedCount = useMemo(
    () => items.filter((item) => !item.trackId).length,
    [items]
  );

  const trackItems = useMemo(() => {
    if (!selectedTrackKey) return [];
    const list = items.filter((item) =>
      selectedTrackKey === "uncategorized"
        ? !item.trackId
        : item.trackId === selectedTrackKey
    );
    return [...list].sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [items, selectedTrackKey]);

  const activeItem = useMemo(
    () => items.find((i) => i._id === activeItemId) ?? null,
    [items, activeItemId]
  );

  // Sync shell header override when drilled into a track
  useEffect(() => {
    if (!selectedTrackKey) {
      setActiveTrackId(null);
      setHeaderOverride(null);
      return;
    }

    const realTrackId =
      selectedTrackKey === "uncategorized" ? null : selectedTrackKey;
    setActiveTrackId(realTrackId);

    const title =
      selectedTrackKey === "uncategorized"
        ? "Uncategorized"
        : (selectedTrack?.name ?? "Prep");

    setHeaderOverride({
      title,
      onBack: () => setSelectedTrackKey(null),
      rightAction: selectedTrack
        ? {
            label: "Edit track",
            icon: <Pencil className="h-5 w-5" />,
            onClick: () => {
              setEditingTrack(selectedTrack);
              setTrackName(selectedTrack.name);
              setTrackColor(selectedTrack.color);
              setTrackSheetOpen(true);
            },
          }
        : undefined,
    });

    return () => {
      setHeaderOverride(null);
    };
  }, [selectedTrackKey, selectedTrack, setActiveTrackId, setHeaderOverride]);

  const handleOpenNewTrack = () => {
    setEditingTrack(null);
    setTrackName("");
    setTrackColor("#10B981");
    setTrackSheetOpen(true);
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
    setTrackSheetOpen(false);
  };

  const handleDeleteTrack = () => {
    if (!editingTrack) return;
    deleteTrack.mutate(editingTrack._id);
    setTrackSheetOpen(false);
    if (selectedTrackKey === editingTrack._id) {
      setSelectedTrackKey(null);
    }
  };

  const handleQuickAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const title = quickTitle.trim();
    if (!title) return;

    createItem.mutate({
      title,
      trackId:
        selectedTrackKey && selectedTrackKey !== "uncategorized"
          ? selectedTrackKey
          : null,
      type: "concept",
      localDate: localToday,
    });
    setQuickTitle("");
  };

  const handleBulkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkText.trim()) return;
    bulkCreateItems.mutate({
      rawText: bulkText,
      trackId:
        selectedTrackKey && selectedTrackKey !== "uncategorized"
          ? selectedTrackKey
          : null,
      type: bulkType,
      pinnedToToday: false,
      localDate: localToday,
    });
    setBulkText("");
    setBulkSheetOpen(false);
  };

  const handleToggleDone = (item: StudyItemDTO) => {
    triggerHaptic(item.done ? "light" : "medium");
    updateItem.mutate({
      id: item._id,
      data: {
        done: !item.done,
        localDate: localToday,
      },
    });
  };

  const handleTogglePinToday = (item: StudyItemDTO) => {
    triggerHaptic("light");
    updateItem.mutate({
      id: item._id,
      data: {
        pinnedToToday: !item.pinnedToToday,
        localDate: localToday,
      },
    });
    toast.success(
      !item.pinnedToToday ? "Pinned to Today" : "Unpinned from Today"
    );
  };

  const handleOpenItemSheet = (item: StudyItemDTO) => {
    setActiveItemId(item._id);
    setItemTitle(item.title);
    setItemType(item.type);
    setItemTrackId(item.trackId ?? "");
    setItemLink(item.link ?? "");
    setItemNotes(item.notes ?? "");
    setNotesMode("edit");
  };

  const handleSaveItemSheet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem) return;
    const trimmed = itemTitle.trim();
    if (!trimmed) return;

    updateItem.mutate({
      id: activeItem._id,
      data: {
        title: trimmed,
        type: itemType,
        trackId: itemTrackId || null,
        link: itemLink.trim(),
        notes: itemNotes,
        localDate: localToday,
      },
    });
    setActiveItemId(null);
    toast.success("Saved prep item");
  };

  const handleDeleteActiveItem = () => {
    if (!activeItem) return;
    deleteItem.mutate(activeItem);
    setActiveItemId(null);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-44 animate-pulse rounded-2xl border border-[#27272A] bg-[#18181B]" />
        <div className="h-20 animate-pulse rounded-2xl border border-[#27272A] bg-[#18181B]" />
        <div className="h-20 animate-pulse rounded-2xl border border-[#27272A] bg-[#18181B]" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Track Overview View */}
      {!selectedTrackKey ? (
        <>
          <PrepHeatmap heatmap={heatmap} />

          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Tracks
              </h2>
              <button
                type="button"
                onClick={handleOpenNewTrack}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-300 transition-transform duration-100 active:scale-[0.96]"
              >
                <Plus className="h-3.5 w-3.5" />
                New Track
              </button>
            </div>

            <div className="space-y-2.5">
              {tracks.map((track) => {
                const ofTrack = items.filter((i) => i.trackId === track._id);
                const doneCount = ofTrack.filter((i) => i.done).length;
                const total = ofTrack.length;
                const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

                return (
                  <button
                    key={track._id}
                    type="button"
                    onClick={() => setSelectedTrackKey(track._id)}
                    className="w-full rounded-2xl border border-[#27272A] bg-[#18181B] p-4 text-left transition-transform duration-100 active:scale-[0.98]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full"
                          style={{ backgroundColor: track.color || "#10B981" }}
                        />
                        <span className="truncate text-base font-semibold text-zinc-50">
                          {track.name}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="font-mono text-xs text-zinc-400">
                          {doneCount} / {total} done
                        </span>
                        <ChevronRight className="h-4 w-4 text-zinc-500" />
                      </div>
                    </div>

                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#09090B]">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}

              {uncategorizedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedTrackKey("uncategorized")}
                  className="flex w-full items-center justify-between rounded-2xl border border-dashed border-[#27272A] bg-[#18181B]/70 p-4 text-left transition-transform duration-100 active:scale-[0.98]"
                >
                  <span className="text-sm font-medium text-zinc-300">
                    Uncategorized
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-zinc-500">
                      {uncategorizedCount} items
                    </span>
                    <ChevronRight className="h-4 w-4 text-zinc-500" />
                  </div>
                </button>
              )}
            </div>
          </section>
        </>
      ) : (
        /* Drill-Down Track View */
        <div className="space-y-3.5">
          {/* Inline Quick Add + Bulk Paste trigger */}
          <form onSubmit={handleQuickAddItem} className="flex gap-2">
            <Input
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="Add topic or problem..."
              className="h-12 flex-1 rounded-xl border-[#27272A] bg-[#18181B] text-sm text-zinc-100 placeholder:text-zinc-500 select-text"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => setBulkSheetOpen(true)}
              aria-label="Bulk paste items"
              className="h-12 w-12 shrink-0 rounded-xl border-[#27272A] bg-[#18181B] text-emerald-400 hover:bg-zinc-900 active:scale-[0.95]"
            >
              <ListPlus className="h-5 w-5" />
            </Button>
            <Button
              type="submit"
              disabled={!quickTitle.trim()}
              aria-label="Add prep item"
              className="h-12 w-12 shrink-0 rounded-xl bg-emerald-500 text-zinc-950 hover:bg-emerald-400 active:scale-[0.95]"
            >
              <Plus className="h-5 w-5" />
            </Button>
          </form>

          {trackItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#27272A] bg-[#18181B]/60 p-8 text-center">
              <p className="text-sm font-medium text-zinc-300">
                No items in this track yet
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Add one above or tap the list icon to bulk paste a syllabus.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {trackItems.map((item) => (
                <div
                  key={item._id}
                  onClick={() => handleOpenItemSheet(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleOpenItemSheet(item);
                    }
                  }}
                  className="flex min-h-[56px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#27272A] bg-[#18181B] px-1.5 pr-2 transition-transform duration-100 active:scale-[0.985]"
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleDone(item);
                    }}
                    aria-label={
                      item.done
                        ? `Unmark ${item.title}`
                        : `Complete ${item.title}`
                    }
                    className="flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl active:scale-[0.9]"
                  >
                    <span
                      className={cn(
                        "flex h-6 w-6 items-center justify-center rounded-full border transition-colors",
                        item.done
                          ? "border-emerald-500 bg-emerald-500 text-zinc-950"
                          : "border-zinc-600 bg-[#09090B]"
                      )}
                    >
                      {item.done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                    </span>
                  </button>

                  <div className="min-w-0 flex-1 py-2">
                    <p
                      className={cn(
                        "truncate text-sm font-medium",
                        item.done
                          ? "text-zinc-500 line-through"
                          : "text-zinc-100"
                      )}
                    >
                      {item.title}
                    </p>
                    <div className="mt-0.5 flex items-center gap-2">
                      <span className="rounded bg-[#09090B] px-1.5 py-0.5 font-mono text-[10px] capitalize text-zinc-400 border border-[#27272A]">
                        {item.type}
                      </span>
                      {item.link && (
                        <span className="font-mono text-[10px] text-emerald-400">
                          Link
                        </span>
                      )}
                      {item.notes && (
                        <span className="font-mono text-[10px] text-zinc-500">
                          Notes
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleTogglePinToday(item);
                    }}
                    aria-label={
                      item.pinnedToToday ? "Unpin from Today" : "Pin to Today"
                    }
                    className={cn(
                      "flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl transition-all active:scale-[0.9]",
                      item.pinnedToToday
                        ? "bg-emerald-500/15 text-emerald-400"
                        : "text-zinc-500 hover:text-zinc-300"
                    )}
                  >
                    <Pin className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Track Bottom Sheet */}
      <BottomSheet
        open={trackSheetOpen}
        onOpenChange={setTrackSheetOpen}
        title={editingTrack ? "Edit Track" : "New Track"}
      >
        <form onSubmit={handleSaveTrack} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-400">
              Track Name
            </label>
            <Input
              autoFocus
              value={trackName}
              onChange={(e) => setTrackName(e.target.value)}
              placeholder="e.g. System Design"
              className="h-12 border-[#27272A] bg-[#09090B] text-sm text-zinc-100 select-text"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-400">Color</label>
            <div className="flex items-center gap-2.5">
              {TRACK_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setTrackColor(hex)}
                  aria-label={`Select color ${hex}`}
                  className={cn(
                    "h-10 w-10 rounded-full border-2 transition-transform active:scale-[0.9]",
                    trackColor === hex
                      ? "border-white scale-110"
                      : "border-transparent"
                  )}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            {editingTrack && (
              <Button
                type="button"
                variant="outline"
                onClick={handleDeleteTrack}
                className="min-h-[48px] rounded-xl border-red-500/30 bg-red-500/10 px-4 text-red-400 hover:bg-red-500/20"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
            <Button
              type="submit"
              disabled={!trackName.trim()}
              className="min-h-[48px] flex-1 rounded-xl bg-emerald-500 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 active:scale-[0.98]"
            >
              {editingTrack ? "Save Track" : "Create Track"}
            </Button>
          </div>
        </form>
      </BottomSheet>

      {/* Bulk Paste Bottom Sheet */}
      <BottomSheet
        open={bulkSheetOpen}
        onOpenChange={setBulkSheetOpen}
        title="Bulk Paste Items"
        description="Paste one topic or problem per line"
      >
        <form onSubmit={handleBulkSubmit} className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {STUDY_ITEM_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setBulkType(t)}
                className={cn(
                  "min-h-[42px] rounded-xl border text-xs font-medium capitalize transition-all active:scale-[0.97]",
                  bulkType === t
                    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                    : "border-[#27272A] bg-[#09090B] text-zinc-400"
                )}
              >
                {t}
              </button>
            ))}
          </div>

          <Textarea
            autoFocus
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            rows={7}
            placeholder={"- Two Sum\n- LRU Cache\n- Topological Sort\n- Consistent Hashing"}
            className="border-[#27272A] bg-[#09090B] font-mono text-xs text-zinc-100 placeholder:text-zinc-600 select-text"
          />

          <Button
            type="submit"
            disabled={!bulkText.trim()}
            className="min-h-[48px] w-full rounded-xl bg-emerald-500 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 active:scale-[0.98]"
          >
            Import Items
          </Button>
        </form>
      </BottomSheet>

      {/* Full-Height Notes & Link Bottom Sheet */}
      <BottomSheet
        open={Boolean(activeItem)}
        onOpenChange={(open) => {
          if (!open) setActiveItemId(null);
        }}
        title="Prep Notes & Link"
        fullHeight
      >
        <form onSubmit={handleSaveItemSheet} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-400">Title</label>
            <Input
              value={itemTitle}
              onChange={(e) => setItemTitle(e.target.value)}
              className="h-12 border-[#27272A] bg-[#09090B] text-sm text-zinc-100 select-text"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            {STUDY_ITEM_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setItemType(t)}
                className={cn(
                  "min-h-[42px] rounded-xl border text-xs font-medium capitalize transition-all active:scale-[0.97]",
                  itemType === t
                    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                    : "border-[#27272A] bg-[#09090B] text-zinc-400"
                )}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-400">Track</label>
            <div className="flex flex-wrap gap-1.5">
              {tracks.map((tr) => (
                <button
                  key={tr._id}
                  type="button"
                  onClick={() => setItemTrackId(tr._id)}
                  className={cn(
                    "min-h-[40px] rounded-xl border px-3 text-xs font-medium transition-all active:scale-[0.97]",
                    itemTrackId === tr._id
                      ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-200"
                      : "border-[#27272A] bg-[#09090B] text-zinc-400"
                  )}
                >
                  {tr.name}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-400">
              Resource URL
            </label>
            <div className="flex gap-2">
              <Input
                value={itemLink}
                onChange={(e) => setItemLink(e.target.value)}
                placeholder="https://leetcode.com/..."
                className="h-11 flex-1 border-[#27272A] bg-[#09090B] text-sm text-zinc-100 select-text"
              />
              {itemLink.trim() && (
                <a
                  href={formatHref(itemLink)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open resource link"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-zinc-400">
                Markdown Notes
              </label>
              <div className="flex gap-1 rounded-lg border border-[#27272A] bg-[#09090B] p-0.5">
                <button
                  type="button"
                  onClick={() => setNotesMode("edit")}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium",
                    notesMode === "edit"
                      ? "bg-zinc-800 text-zinc-100"
                      : "text-zinc-500"
                  )}
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setNotesMode("preview")}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium",
                    notesMode === "preview"
                      ? "bg-zinc-800 text-zinc-100"
                      : "text-zinc-500"
                  )}
                >
                  Preview
                </button>
              </div>
            </div>

            {notesMode === "edit" ? (
              <Textarea
                value={itemNotes}
                onChange={(e) => setItemNotes(e.target.value)}
                rows={9}
                placeholder="Key patterns, complexity, edge cases..."
                className="border-[#27272A] bg-[#09090B] font-mono text-xs text-zinc-100 select-text"
              />
            ) : (
              <div className="min-h-[190px] rounded-xl border border-[#27272A] bg-[#09090B] p-3.5 select-text">
                <MarkdownPreview content={itemNotes} />
              </div>
            )}
          </div>

          <div className="flex gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={handleDeleteActiveItem}
              className="min-h-[48px] rounded-xl border-red-500/30 bg-red-500/10 px-4 text-red-400 hover:bg-red-500/20"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
            <Button
              type="submit"
              disabled={!itemTitle.trim()}
              className="min-h-[48px] flex-1 rounded-xl bg-emerald-500 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 active:scale-[0.98]"
            >
              Save Notes
            </Button>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
}
