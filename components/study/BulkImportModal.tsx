"use client";

import { useMemo, useState } from "react";
import { Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  getLocalTodayDate,
  useBulkCreateStudyItems,
  type StudyTrackDTO,
} from "@/hooks/useStudyItems";
import {
  STUDY_ITEM_TYPES,
  parseBulkStudyLines,
  type StudyItemType,
} from "@/lib/study-utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { STUDY_TYPE_META } from "./study-helpers";

interface BulkImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tracks: StudyTrackDTO[];
  defaultTrackId?: string | null;
}

export function BulkImportModal({
  open,
  onOpenChange,
  tracks,
  defaultTrackId = null,
}: BulkImportModalProps) {
  const bulkCreate = useBulkCreateStudyItems();

  const [rawText, setRawText] = useState("");
  const [trackId, setTrackId] = useState<string>(defaultTrackId ?? "");
  const [type, setType] = useState<StudyItemType>("concept");
  const [addToToday, setAddToToday] = useState(false);
  const [spacedRepetition, setSpacedRepetition] = useState(false);

  const detectedItems = useMemo(() => parseBulkStudyLines(rawText), [rawText]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (detectedItems.length === 0) return;

    bulkCreate.mutate({
      rawText,
      trackId: trackId || null,
      type,
      addToToday,
      localDate: getLocalTodayDate(),
      spacedRepetition,
    });

    setRawText("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border border-[#27272A] bg-[#18181B] text-zinc-100 sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center justify-between pr-6">
            <DialogTitle className="flex items-center gap-2 text-base font-semibold text-zinc-50">
              <Upload className="h-4 w-4 text-emerald-400" />
              Bulk Import Study Items
            </DialogTitle>
            <Badge
              variant="outline"
              className="border-emerald-500/30 bg-emerald-500/10 font-mono text-[11px] text-emerald-300"
            >
              {detectedItems.length} item{detectedItems.length === 1 ? "" : "s"}{" "}
              detected
            </Badge>
          </div>
          <DialogDescription className="text-xs text-zinc-400">
            Paste a syllabus, reading list, or LeetCode problems — bullets,
            checkboxes, and numbering are stripped automatically.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="bulk-raw-text" className="text-xs text-zinc-300">
              Items (one per line)
            </Label>
            <Textarea
              id="bulk-raw-text"
              rows={7}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={`- Consistent Hashing & Virtual Nodes\n- [ ] Raft Leader Election\n1. Two Sum\n2. LRU Cache`}
              className="border-[#27272A] bg-[#09090B] font-mono text-xs text-zinc-100 placeholder:text-zinc-600"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="bulk-track" className="text-xs text-zinc-300">
                Track
              </Label>
              <select
                id="bulk-track"
                value={trackId}
                onChange={(e) => setTrackId(e.target.value)}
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
              <Label className="text-xs text-zinc-300">Type</Label>
              <div className="grid h-9 grid-cols-3 rounded-md border border-[#27272A] bg-[#09090B] p-0.5">
                {STUDY_ITEM_TYPES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setType(t)}
                    className={cn(
                      "rounded text-xs font-medium transition-colors",
                      type === t
                        ? "bg-zinc-800 text-zinc-100"
                        : "text-zinc-500 hover:text-zinc-300"
                    )}
                  >
                    {STUDY_TYPE_META[t].label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs text-zinc-200">
              <input
                type="checkbox"
                checked={addToToday}
                onChange={(e) => setAddToToday(e.target.checked)}
                className="h-3.5 w-3.5 accent-emerald-500"
              />
              <span>Add all to Today</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs text-zinc-200">
              <input
                type="checkbox"
                checked={spacedRepetition}
                onChange={(e) => setSpacedRepetition(e.target.checked)}
                className="h-3.5 w-3.5 accent-emerald-500"
              />
              <span>Enable Spaced Repetition</span>
            </label>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={detectedItems.length === 0}
              className="bg-emerald-500 font-medium text-zinc-950 hover:bg-emerald-400 disabled:opacity-40"
            >
              Import {detectedItems.length || ""} Item
              {detectedItems.length === 1 ? "" : "s"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
