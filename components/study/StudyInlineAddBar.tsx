"use client";

import { useState } from "react";
import {
  CalendarCheck,
  ChevronDown,
  Folder,
  Inbox,
  Plus,
  Repeat,
  Upload,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  getLocalTodayDate,
  useCreateStudyItem,
  type StudyTrackDTO,
} from "@/hooks/useStudyItems";
import { STUDY_ITEM_TYPES, type StudyItemType } from "@/lib/study-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { STUDY_TYPE_META } from "./study-helpers";

interface StudyInlineAddBarProps {
  tracks: StudyTrackDTO[];
  defaultToday?: boolean;
  defaultTrackId?: string | null;
  compact?: boolean;
  onOpenBulkImport?: () => void;
}

export function StudyInlineAddBar({
  tracks,
  defaultToday = true,
  defaultTrackId = null,
  compact = false,
  onOpenBulkImport,
}: StudyInlineAddBarProps) {
  const createItem = useCreateStudyItem();

  const [title, setTitle] = useState("");
  const [trackId, setTrackId] = useState<string | null>(defaultTrackId);
  const [type, setType] = useState<StudyItemType>("concept");
  const [addToToday, setAddToToday] = useState(defaultToday);
  const [spacedRepetition, setSpacedRepetition] = useState(false);
  const [trackPopoverOpen, setTrackPopoverOpen] = useState(false);

  const selectedTrack = tracks.find((t) => t._id === trackId) ?? null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;

    const localToday = getLocalTodayDate();
    const isUrl = /^https?:\/\/\S+$/i.test(trimmed);

    createItem.mutate({
      title: trimmed,
      trackId,
      type: isUrl ? "resource" : type,
      status: addToToday ? "today" : "backlog",
      scheduledDate: addToToday ? localToday : null,
      spacedRepetition,
      nextReviewDate: spacedRepetition ? localToday : null,
      links: isUrl ? [{ title: "", url: trimmed }] : [],
      resourceUrl: isUrl ? trimmed : undefined,
      localDate: localToday,
    });

    setTitle("");
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        "rounded-xl border border-[#27272A] bg-[#18181B]/95 backdrop-blur-md",
        compact ? "p-2.5 space-y-2" : "sticky top-14 z-20 p-3 space-y-2.5 shadow-lg"
      )}
    >
      <div className="flex items-center gap-2">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add topic, LeetCode problem, or paste URL..."
          className="h-9 flex-1 border-[#27272A] bg-[#09090B] text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:border-emerald-500/60"
        />

        <Button
          type="submit"
          size="sm"
          disabled={!title.trim()}
          className="h-9 shrink-0 gap-1 bg-emerald-500 px-3 font-medium text-zinc-950 hover:bg-emerald-400 disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" />
          <span className={cn(compact && "hidden sm:inline")}>Add</span>
        </Button>

        {onOpenBulkImport && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenBulkImport}
            className="h-9 shrink-0 gap-1.5 border-[#27272A] bg-[#09090B] px-2.5 text-xs text-zinc-300 hover:bg-zinc-800 hover:text-zinc-100"
          >
            <Upload className="h-3.5 w-3.5 text-emerald-400" />
            <span className={cn(compact && "hidden xl:inline")}>
              Bulk Import
            </span>
          </Button>
        )}
      </div>

      {/* Controls row: Track pill + Type + Today/Backlog + Spaced Repetition */}
      <div className="flex flex-wrap items-center gap-1.5">
        {/* Track Picker Pill */}
        <Popover open={trackPopoverOpen} onOpenChange={setTrackPopoverOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[#27272A] bg-[#09090B] px-2 text-xs text-zinc-300 transition-colors hover:border-zinc-700 hover:text-zinc-100"
            >
              {selectedTrack ? (
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: selectedTrack.color }}
                />
              ) : (
                <Folder className="h-3 w-3 text-zinc-500" />
              )}
              <span className="max-w-[110px] truncate">
                {selectedTrack ? selectedTrack.name : "No Track"}
              </span>
              <ChevronDown className="h-3 w-3 text-zinc-500" />
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            className="w-48 border border-[#27272A] bg-[#18181B] p-1 text-zinc-100"
          >
            <button
              type="button"
              onClick={() => {
                setTrackId(null);
                setTrackPopoverOpen(false);
              }}
              className={cn(
                "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors hover:bg-zinc-800",
                trackId === null && "bg-zinc-800/80 text-emerald-300"
              )}
            >
              <Folder className="h-3 w-3 text-zinc-500" />
              <span>Uncategorized</span>
            </button>
            {tracks.map((track) => (
              <button
                key={track._id}
                type="button"
                onClick={() => {
                  setTrackId(track._id);
                  setTrackPopoverOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors hover:bg-zinc-800",
                  trackId === track._id && "bg-zinc-800/80 text-emerald-300"
                )}
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: track.color }}
                />
                <span className="truncate">{track.name}</span>
              </button>
            ))}
          </PopoverContent>
        </Popover>

        {/* Type Pills */}
        <div className="inline-flex h-7 items-center rounded-md border border-[#27272A] bg-[#09090B] p-0.5">
          {STUDY_ITEM_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={cn(
                "rounded px-2 py-0.5 text-[11px] font-medium transition-colors",
                type === t
                  ? "bg-zinc-800 text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-300"
              )}
            >
              {STUDY_TYPE_META[t].label}
            </button>
          ))}
        </div>

        {/* Today vs Backlog Toggle */}
        <button
          type="button"
          onClick={() => setAddToToday((prev) => !prev)}
          className={cn(
            "inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition-colors",
            addToToday
              ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
              : "border-[#27272A] bg-[#09090B] text-zinc-400 hover:text-zinc-200"
          )}
        >
          {addToToday ? (
            <>
              <CalendarCheck className="h-3 w-3" />
              <span>Today</span>
            </>
          ) : (
            <>
              <Inbox className="h-3 w-3" />
              <span>Backlog</span>
            </>
          )}
        </button>

        {/* Spaced Repetition Toggle */}
        <button
          type="button"
          onClick={() => setSpacedRepetition((prev) => !prev)}
          title="Toggle Spaced Repetition"
          className={cn(
            "inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition-colors",
            spacedRepetition
              ? "border-teal-400/40 bg-teal-500/15 text-teal-200"
              : "border-[#27272A] bg-[#09090B] text-zinc-500 hover:text-zinc-200"
          )}
        >
          <Repeat className="h-3 w-3" />
          <span>{compact ? "SR" : "Spaced Rep"}</span>
        </button>
      </div>
    </form>
  );
}
