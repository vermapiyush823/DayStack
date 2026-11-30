"use client";

import { useState } from "react";
import {
  Check,
  ExternalLink,
  Link2,
  Play,
  Plus,
  Repeat,
  Save,
  Timer,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  getLocalTodayDate,
  useUpdateStudyItem,
  type StudyItemDTO,
  type StudyLinkDTO,
  type StudyTrackDTO,
} from "@/hooks/useStudyItems";
import { useUserPreferences } from "@/hooks/useUserPreferences";
import {
  STUDY_ITEM_STATUSES,
  STUDY_ITEM_TYPES,
  type StudyItemStatus,
  type StudyItemType,
} from "@/lib/study-utils";
import { useTimerStore } from "@/store/useTimerStore";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { MarkdownPreview } from "./MarkdownPreview";
import { STUDY_TYPE_META } from "./study-helpers";

interface StudyNotesSheetProps {
  item: StudyItemDTO | null;
  tracks: StudyTrackDTO[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function StudyNotesSheet({
  item,
  tracks,
  open,
  onOpenChange,
}: StudyNotesSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full overflow-y-auto border-l border-[#27272A] bg-[#18181B] p-0 text-zinc-100 sm:max-w-xl"
      >
        {item && (
          <StudyNotesSheetForm
            key={item._id}
            item={item}
            tracks={tracks}
            onClose={() => onOpenChange(false)}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function StudyNotesSheetForm({
  item,
  tracks,
  onClose,
}: {
  item: StudyItemDTO;
  tracks: StudyTrackDTO[];
  onClose: () => void;
}) {
  const updateItem = useUpdateStudyItem();
  const { data: preferences } = useUserPreferences();
  const { activeTaskId, activeTargetType, isRunning, startFocusSession } =
    useTimerStore();

  const defaultFocusMins = preferences?.defaultTimerMinutes ?? 50;

  const [title, setTitle] = useState(item.title);
  const [trackId, setTrackId] = useState<string>(item.trackId ?? "");
  const [type, setType] = useState<StudyItemType>(item.type ?? "concept");
  const [status, setStatus] = useState<StudyItemStatus>(
    item.status ?? "backlog"
  );
  const [spacedRepetition, setSpacedRepetition] = useState(
    Boolean(item.spacedRepetition)
  );
  const [recallPrompt, setRecallPrompt] = useState(item.recallPrompt ?? "");
  const [notes, setNotes] = useState(item.notes ?? "");
  const [links, setLinks] = useState<StudyLinkDTO[]>(
    Array.isArray(item.links) ? item.links : []
  );
  const [notesTab, setNotesTab] = useState<"write" | "preview">(
    item.notes?.trim() ? "preview" : "write"
  );

  const [newLinkTitle, setNewLinkTitle] = useState("");
  const [newLinkUrl, setNewLinkUrl] = useState("");

  const isFocusedThisItem =
    activeTaskId === item._id && activeTargetType === "study";

  const handleSaveDetails = () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      toast.warning("Title cannot be empty");
      return;
    }

    const localToday = getLocalTodayDate();
    updateItem.mutate({
      id: item._id,
      data: {
        title: trimmedTitle,
        trackId: trackId || null,
        type,
        status,
        completedDate:
          status === "done" ? (item.completedDate ?? localToday) : null,
        scheduledDate:
          status === "today"
            ? (item.scheduledDate ?? localToday)
            : item.scheduledDate,
        spacedRepetition,
        recallPrompt,
        notes,
        links,
        localDate: localToday,
      },
    });
    toast.success("Study notes saved");
  };

  const handleImmediatePatch = (patch: Record<string, unknown>) => {
    updateItem.mutate({
      id: item._id,
      data: {
        ...patch,
        localDate: getLocalTodayDate(),
      },
    });
  };

  const handleAddLink = () => {
    const rawUrl = newLinkUrl.trim();
    if (!rawUrl) return;
    const normalizedUrl = /^https?:\/\//i.test(rawUrl)
      ? rawUrl
      : `https://${rawUrl}`;
    try {
      new URL(normalizedUrl);
    } catch {
      toast.warning("Enter a valid URL");
      return;
    }

    const updatedLinks = [
      ...links,
      { title: newLinkTitle.trim(), url: normalizedUrl },
    ];
    setLinks(updatedLinks);
    setNewLinkTitle("");
    setNewLinkUrl("");
    handleImmediatePatch({ links: updatedLinks });
  };

  const handleRemoveLink = (index: number) => {
    const updatedLinks = links.filter((_, i) => i !== index);
    setLinks(updatedLinks);
    handleImmediatePatch({ links: updatedLinks });
  };

  const handleStartStudyTimer = () => {
    startFocusSession(
      item._id,
      title.trim() || item.title,
      defaultFocusMins,
      "study"
    );
    toast.success(
      `Started ${defaultFocusMins}m Study Focus on "${title.trim() || item.title}"`
    );
  };

  return (
    <>
      <SheetHeader className="border-b border-[#27272A] px-5 py-4">
        <div className="flex flex-wrap items-center gap-2 pr-8">
          <Badge
            variant="outline"
            className="border-emerald-500/30 bg-emerald-500/10 font-mono text-[10px] text-emerald-300"
          >
            Study Item
          </Badge>
          {(item.focusedMinutes ?? 0) > 0 && (
            <Badge
              variant="outline"
              className="border-[#27272A] bg-[#09090B] font-mono text-[10px] text-zinc-300"
            >
              <Timer className="mr-1 h-2.5 w-2.5 text-emerald-400" />
              {item.focusedMinutes}m focused
            </Badge>
          )}
        </div>
        <SheetTitle className="sr-only">{item.title}</SheetTitle>
        <SheetDescription className="sr-only">
          Edit study topic details, active recall prompt, markdown notes, and
          reference links.
        </SheetDescription>
      </SheetHeader>

      <div className="space-y-5 p-5">
        {/* Editable Title + Focus Timer CTA */}
        <div className="space-y-2">
          <Label htmlFor="sheet-study-title" className="text-xs text-zinc-400">
            Topic Title
          </Label>
          <Input
            id="sheet-study-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="border-[#27272A] bg-[#09090B] text-sm font-medium text-zinc-100"
          />
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button
              type="button"
              size="sm"
              onClick={handleStartStudyTimer}
              className={cn(
                "h-8 gap-1.5 text-xs font-medium",
                isFocusedThisItem && isRunning
                  ? "border border-emerald-500/40 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30"
                  : "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
              )}
            >
              <Play className="h-3.5 w-3.5" />
              {isFocusedThisItem && isRunning
                ? "Focus Timer Running"
                : `Start Study Focus Timer (${defaultFocusMins}m)`}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSaveDetails}
              className="h-8 gap-1.5 border-[#27272A] bg-[#09090B] text-xs text-zinc-200 hover:bg-zinc-800"
            >
              <Save className="h-3.5 w-3.5 text-emerald-400" />
              Save Changes
            </Button>
          </div>
        </div>

        {/* Track, Type, Status */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="sheet-track" className="text-xs text-zinc-400">
              Track
            </Label>
            <select
              id="sheet-track"
              value={trackId}
              onChange={(e) => {
                const next = e.target.value;
                setTrackId(next);
                handleImmediatePatch({ trackId: next || null });
              }}
              className="h-9 w-full rounded-md border border-[#27272A] bg-[#09090B] px-2.5 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
            >
              <option value="">Uncategorized</option>
              {tracks.map((track) => (
                <option key={track._id} value={track._id}>
                  {track.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sheet-type" className="text-xs text-zinc-400">
              Type
            </Label>
            <select
              id="sheet-type"
              value={type}
              onChange={(e) => {
                const next = e.target.value as StudyItemType;
                setType(next);
                handleImmediatePatch({ type: next });
              }}
              className="h-9 w-full rounded-md border border-[#27272A] bg-[#09090B] px-2.5 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
            >
              {STUDY_ITEM_TYPES.map((t) => (
                <option key={t} value={t}>
                  {STUDY_TYPE_META[t].label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sheet-status" className="text-xs text-zinc-400">
              Status
            </Label>
            <select
              id="sheet-status"
              value={status}
              onChange={(e) => {
                const next = e.target.value as StudyItemStatus;
                setStatus(next);
                const localToday = getLocalTodayDate();
                handleImmediatePatch({
                  status: next,
                  completedDate: next === "done" ? localToday : null,
                  scheduledDate:
                    next === "today" ? localToday : item.scheduledDate,
                });
              }}
              className="h-9 w-full rounded-md border border-[#27272A] bg-[#09090B] px-2.5 text-xs capitalize text-zinc-100 focus:border-emerald-500 focus:outline-none"
            >
              {STUDY_ITEM_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s === "today" ? "Today" : s === "done" ? "Done" : "Backlog"}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Spaced Repetition Toggle */}
        <div className="flex items-center justify-between gap-3 rounded-lg border border-[#27272A] bg-[#09090B]/70 px-3.5 py-2.5">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-100">
              <Repeat className="h-3.5 w-3.5 text-teal-400" />
              Spaced Repetition
            </div>
            <p className="text-[11px] text-zinc-500">
              {spacedRepetition
                ? `Scheduled review: ${item.nextReviewDate ?? getLocalTodayDate()}`
                : "One-time task — check off once to mark done"}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={spacedRepetition}
            onClick={() => {
              const next = !spacedRepetition;
              setSpacedRepetition(next);
              handleImmediatePatch({
                spacedRepetition: next,
                nextReviewDate: next
                  ? (item.nextReviewDate ?? getLocalTodayDate())
                  : (item.nextReviewDate ?? null),
              });
            }}
            className={cn(
              "flex h-6 w-11 shrink-0 items-center rounded-full border p-0.5 transition-colors",
              spacedRepetition
                ? "justify-end border-emerald-500 bg-emerald-500/25"
                : "justify-start border-[#27272A] bg-zinc-900"
            )}
          >
            <span
              className={cn(
                "h-4 w-4 rounded-full transition-colors",
                spacedRepetition ? "bg-emerald-400" : "bg-zinc-500"
              )}
            />
          </button>
        </div>

        {/* Active Recall Prompt */}
        <div className="space-y-1.5">
          <Label htmlFor="sheet-recall-prompt" className="text-xs text-zinc-400">
            Recall Prompt (optional question shown before notes during review)
          </Label>
          <Input
            id="sheet-recall-prompt"
            value={recallPrompt}
            onChange={(e) => setRecallPrompt(e.target.value)}
            placeholder="e.g., How do virtual nodes reduce hot spots in consistent hashing?"
            className="border-[#27272A] bg-[#09090B] text-xs text-zinc-100"
          />
        </div>

        {/* Markdown Notes with Write | Preview Toggle */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="sheet-notes" className="text-xs text-zinc-400">
              Markdown Notes
            </Label>
            <div className="inline-flex rounded-md border border-[#27272A] bg-[#09090B] p-0.5">
              <button
                type="button"
                onClick={() => setNotesTab("write")}
                className={cn(
                  "rounded px-2.5 py-1 text-[11px] font-medium transition-colors",
                  notesTab === "write"
                    ? "bg-zinc-800 text-zinc-100"
                    : "text-zinc-500 hover:text-zinc-300"
                )}
              >
                Write
              </button>
              <button
                type="button"
                onClick={() => setNotesTab("preview")}
                className={cn(
                  "rounded px-2.5 py-1 text-[11px] font-medium transition-colors",
                  notesTab === "preview"
                    ? "bg-zinc-800 text-zinc-100"
                    : "text-zinc-500 hover:text-zinc-300"
                )}
              >
                Preview
              </button>
            </div>
          </div>

          {notesTab === "write" ? (
            <Textarea
              id="sheet-notes"
              rows={8}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write key takeaways, tradeoffs, or code snippets in Markdown..."
              className="border-[#27272A] bg-[#09090B] font-mono text-xs leading-relaxed text-zinc-100"
            />
          ) : (
            <div className="min-h-[168px] rounded-lg border border-[#27272A] bg-[#09090B] p-3.5">
              <MarkdownPreview content={notes} />
            </div>
          )}
        </div>

        {/* Reference Links + Legacy resourceUrl */}
        <div className="space-y-2.5">
          <Label className="flex items-center gap-1.5 text-xs text-zinc-400">
            <Link2 className="h-3.5 w-3.5" />
            Reference Links
          </Label>

          {item.resourceUrl && (
            <div className="flex items-center justify-between gap-2 rounded-md border border-[#27272A] bg-[#09090B]/70 px-2.5 py-1.5 text-xs">
              <a
                href={item.resourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-w-0 items-center gap-1.5 truncate text-emerald-300 hover:underline"
              >
                <ExternalLink className="h-3 w-3 shrink-0" />
                <span className="truncate">{item.resourceUrl}</span>
              </a>
              <span className="shrink-0 font-mono text-[10px] text-zinc-500">
                Legacy URL
              </span>
            </div>
          )}

          {links.length > 0 && (
            <ul className="space-y-1.5">
              {links.map((link, idx) => (
                <li
                  key={`${link.url}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-md border border-[#27272A] bg-[#09090B] px-2.5 py-1.5 text-xs"
                >
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-w-0 items-center gap-1.5 text-emerald-300 hover:underline"
                  >
                    <ExternalLink className="h-3 w-3 shrink-0" />
                    <span className="truncate">
                      {link.title?.trim() || link.url}
                    </span>
                  </a>
                  <button
                    type="button"
                    onClick={() => handleRemoveLink(idx)}
                    aria-label="Remove link"
                    className="rounded p-1 text-zinc-500 hover:bg-rose-500/10 hover:text-rose-400"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
            <Input
              value={newLinkTitle}
              onChange={(e) => setNewLinkTitle(e.target.value)}
              placeholder="Label (optional)"
              className="h-8 border-[#27272A] bg-[#09090B] text-xs text-zinc-100"
            />
            <Input
              value={newLinkUrl}
              onChange={(e) => setNewLinkUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddLink();
                }
              }}
              placeholder="https://..."
              className="h-8 border-[#27272A] bg-[#09090B] text-xs text-zinc-100"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddLink}
              disabled={!newLinkUrl.trim()}
              className="h-8 gap-1 border-[#27272A] bg-[#09090B] text-xs text-zinc-200 hover:bg-zinc-800"
            >
              <Plus className="h-3 w-3" />
              Add
            </Button>
          </div>
        </div>

        <div className="flex justify-end border-t border-[#27272A] pt-4">
          <Button
            type="button"
            onClick={() => {
              handleSaveDetails();
              onClose();
            }}
            className="gap-1.5 bg-emerald-500 text-xs font-medium text-zinc-950 hover:bg-emerald-400"
          >
            <Check className="h-3.5 w-3.5" />
            Save &amp; Close
          </Button>
        </div>
      </div>
    </>
  );
}
