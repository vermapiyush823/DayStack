"use client";

import { useState } from "react";
import {
  CalendarPlus,
  Check,
  ExternalLink,
  Eye,
  FileText,
  HelpCircle,
  Repeat,
  Timer,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  getLocalTodayDate,
  useDeleteStudyItem,
  useReviewStudyItem,
  useUpdateStudyItem,
  type StudyItemDTO,
  type StudyTrackDTO,
} from "@/hooks/useStudyItems";
import type { StudyConfidence } from "@/models/StudyItem";
import { MarkdownPreview } from "./MarkdownPreview";
import {
  CONFIDENCE_BADGE,
  REVIEW_CHOICES,
  STUDY_TYPE_META,
} from "./study-helpers";

interface StudyItemRowProps {
  item: StudyItemDTO;
  track: StudyTrackDTO | null;
  localToday: string;
  onSelect: (item: StudyItemDTO) => void;
  showAddToToday?: boolean;
  showCompletedDate?: boolean;
  portableHighlight?: boolean;
}

export function StudyItemRow({
  item,
  track,
  localToday,
  onSelect,
  showAddToToday = false,
  showCompletedDate = false,
  portableHighlight = false,
}: StudyItemRowProps) {
  const updateItem = useUpdateStudyItem();
  const deleteItem = useDeleteStudyItem();
  const reviewItem = useReviewStudyItem();

  const [reviewExpanded, setReviewExpanded] = useState(false);
  const [notesRevealed, setNotesRevealed] = useState(false);

  const status = item.status ?? "backlog";
  const isDone = status === "done";
  const isSR = Boolean(item.spacedRepetition);
  const itemType = item.type ?? "concept";
  const typeMeta = STUDY_TYPE_META[itemType] ?? STUDY_TYPE_META.concept;
  const primaryLink =
    (item.links && item.links[0]?.url) || item.resourceUrl || null;
  const hasNotes = Boolean(item.notes?.trim());
  const hasPrompt = Boolean(item.recallPrompt?.trim());

  const handleToggleDone = () => {
    if (isDone) {
      const fallbackStatus =
        item.scheduledDate === localToday ? "today" : "backlog";
      updateItem.mutate({
        id: item._id,
        data: {
          status: fallbackStatus,
          completedDate: null,
          localDate: localToday,
        },
      });
    } else {
      updateItem.mutate({
        id: item._id,
        data: {
          status: "done",
          completedDate: localToday,
          localDate: localToday,
        },
      });
    }
  };

  const handleAddToToday = () => {
    updateItem.mutate({
      id: item._id,
      data: {
        status: "today",
        scheduledDate: localToday,
        localDate: localToday,
      },
    });
  };

  const handleToggleReview = () => {
    setReviewExpanded((prev) => {
      const next = !prev;
      if (!next) {
        setNotesRevealed(false);
      }
      return next;
    });
  };

  const handleSelectConfidence = (confidence: StudyConfidence) => {
    setReviewExpanded(false);
    setNotesRevealed(false);
    reviewItem.mutate({
      id: item._id,
      confidence,
      localDate: getLocalTodayDate(),
    });
  };

  const showConfidenceButtons = !hasNotes || notesRevealed;

  return (
    <div
      className={cn(
        "group rounded-lg border border-[#27272A] bg-[#09090B]/70 p-2.5 transition-colors hover:border-zinc-700",
        isDone && "opacity-75"
      )}
    >
      <div className="flex items-start gap-2.5">
        {/* Left Action: One-Tap Checkbox for One-Time Items OR Review/Checkbox */}
        {!isSR || isDone ? (
          <button
            type="button"
            onClick={handleToggleDone}
            aria-label={isDone ? `Uncheck ${item.title}` : `Complete ${item.title}`}
            className={cn(
              "mt-0.5 flex min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 lg:h-5 lg:w-5 shrink-0 items-center justify-center rounded-md border transition-colors",
              isDone
                ? "border-emerald-500 bg-emerald-500 text-zinc-950"
                : "border-zinc-700 bg-[#18181B] text-transparent hover:border-emerald-400"
            )}
          >
            <Check className="h-3.5 w-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleToggleReview}
            aria-label={`Review ${item.title}`}
            title="Active Recall Review"
            className={cn(
              "mt-0.5 flex min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 lg:h-6 lg:px-2 shrink-0 items-center justify-center gap-1 rounded-md border text-[11px] font-medium transition-colors",
              reviewExpanded
                ? "border-emerald-500 bg-emerald-500 text-zinc-950"
                : "border-teal-500/40 bg-teal-500/10 text-teal-200 hover:bg-teal-500/20"
            )}
          >
            <Repeat className="h-3 w-3" />
            <span className="hidden sm:inline">Review</span>
          </button>
        )}

        {/* Clickable Content Body -> Opens Notes Drawer */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onSelect(item)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSelect(item);
            }
          }}
          className="min-w-0 flex-1 cursor-pointer space-y-1 text-left focus:outline-none"
        >
          <div className="flex items-center gap-1.5">
            <p
              className={cn(
                "truncate text-sm font-medium transition-colors group-hover:text-emerald-200",
                isDone ? "text-zinc-500 line-through" : "text-zinc-100"
              )}
              title={item.title}
            >
              {item.title}
            </p>
            {primaryLink && (
              <a
                href={primaryLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label="Open study link"
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-zinc-400 hover:bg-zinc-800 hover:text-emerald-300"
              >
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {track ? (
              <span className="inline-flex items-center gap-1 rounded bg-zinc-800/90 px-1.5 py-0.5 font-mono text-[10px] text-zinc-200">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: track.color }}
                />
                {track.name}
              </span>
            ) : (
              item.category &&
              item.category !== "General" && (
                <span className="rounded bg-zinc-800/80 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                  {item.category}
                </span>
              )
            )}

            <span
              className={cn(
                "rounded border px-1.5 py-0.5 font-mono text-[10px]",
                typeMeta.badgeClass
              )}
            >
              {typeMeta.label}
            </span>

            {isSR && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] capitalize",
                  CONFIDENCE_BADGE[item.confidence ?? "hard"]
                )}
              >
                <Repeat className="h-2.5 w-2.5" />
                {item.confidence ?? "hard"}
              </span>
            )}

            {(item.focusedMinutes ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-300/80">
                <Timer className="h-2.5 w-2.5" />
                {item.focusedMinutes}m
              </span>
            )}

            {hasNotes && (
              <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-zinc-500">
                <FileText className="h-2.5 w-2.5" />
                Notes
              </span>
            )}

            {showCompletedDate && item.completedDate && (
              <span className="font-mono text-[10px] text-emerald-400/80">
                Done {item.completedDate}
              </span>
            )}

            {portableHighlight && (primaryLink || hasNotes) && (
              <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                Portable
              </span>
            )}
          </div>
        </div>

        {/* Right Quick Actions */}
        <div className="flex shrink-0 items-center gap-1">
          {showAddToToday && status === "backlog" && (
            <button
              type="button"
              onClick={handleAddToToday}
              title="Add to Today"
              className="inline-flex min-h-[44px] lg:min-h-0 lg:h-7 items-center gap-1 rounded-md border border-[#27272A] bg-[#18181B] px-2 text-[11px] font-medium text-zinc-300 transition-colors hover:border-emerald-500/50 hover:text-emerald-300"
            >
              <CalendarPlus className="h-3 w-3 text-emerald-400" />
              <span className="hidden sm:inline">Add to Today</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => deleteItem.mutate(item)}
            aria-label="Delete study item"
            className="flex min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 lg:h-7 lg:w-7 shrink-0 items-center justify-center rounded-md text-zinc-600 transition-colors hover:bg-rose-500/10 hover:text-rose-400 lg:opacity-0 lg:group-hover:opacity-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Active Recall Card Expansion */}
      {isSR && !isDone && reviewExpanded && (
        <div className="mt-2.5 space-y-2.5 border-t border-[#27272A] pt-2.5">
          {hasPrompt && (
            <div className="rounded-md border border-teal-500/20 bg-teal-500/5 px-2.5 py-2">
              <div className="mb-1 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-teal-300">
                <HelpCircle className="h-3 w-3" />
                Active Recall Prompt
              </div>
              <p className="text-xs leading-relaxed text-zinc-200">
                {item.recallPrompt}
              </p>
            </div>
          )}

          {hasNotes && !notesRevealed && (
            <button
              type="button"
              onClick={() => setNotesRevealed(true)}
              className="flex w-full items-center justify-center gap-1.5 rounded-md border border-[#27272A] bg-[#18181B] px-3 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-emerald-500/40 hover:text-emerald-300"
            >
              <Eye className="h-3.5 w-3.5" />
              Reveal Answer / Notes
            </button>
          )}

          {hasNotes && notesRevealed && (
            <div className="rounded-md border border-[#27272A] bg-[#18181B]/90 p-2.5">
              <MarkdownPreview content={item.notes ?? ""} />
            </div>
          )}

          {showConfidenceButtons && (
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {REVIEW_CHOICES.map((choice) => (
                <button
                  key={choice.confidence}
                  type="button"
                  onClick={() => handleSelectConfidence(choice.confidence)}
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
      )}
    </div>
  );
}
