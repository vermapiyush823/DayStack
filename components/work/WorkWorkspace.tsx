"use client";

import { useMemo, useState } from "react";
import { format } from "date-fns";
import {
  Check,
  ExternalLink,
  Pin,
  Plus,
  Trash2,
} from "lucide-react";
import { triggerHaptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import { WORK_TASK_BUCKETS, type WorkTaskBucket } from "@/lib/work-utils";
import {
  useCreateWorkTask,
  useDeleteWorkTask,
  useUpdateWorkTask,
  useWorkTasks,
  type WorkTaskDTO,
} from "@/hooks/useWorkTasks";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type WorkFilter = "today" | "upcoming" | "idea" | "done";

const FILTER_OPTIONS: { id: WorkFilter; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "upcoming", label: "Upcoming" },
  { id: "idea", label: "Ideas" },
  { id: "done", label: "Done" },
];

function formatHref(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function getLinkLabel(raw: string): string {
  try {
    const url = new URL(formatHref(raw));
    return url.hostname.replace(/^www\./, "");
  } catch {
    return "Link";
  }
}

export function WorkWorkspace() {
  const localToday = format(new Date(), "yyyy-MM-dd");
  const { data, isLoading } = useWorkTasks();
  const createTask = useCreateWorkTask();
  const updateTask = useUpdateWorkTask();
  const deleteTask = useDeleteWorkTask();

  const [filter, setFilter] = useState<WorkFilter>("today");
  const [quickTitle, setQuickTitle] = useState("");
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

  // Edit sheet form state
  const [editTitle, setEditTitle] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editLink, setEditLink] = useState("");
  const [editBucket, setEditBucket] = useState<WorkTaskBucket>("today");
  const [editPinned, setEditPinned] = useState(false);

  const tasks = useMemo(() => data?.tasks ?? [], [data?.tasks]);

  const counts = useMemo(() => {
    const today = tasks.filter(
      (t) => !t.done && (t.bucket === "today" || t.pinnedToToday)
    ).length;
    const upcoming = tasks.filter(
      (t) => !t.done && t.bucket === "upcoming"
    ).length;
    const idea = tasks.filter((t) => !t.done && t.bucket === "idea").length;
    const done = tasks.filter((t) => t.done).length;
    return { today, upcoming, idea, done };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    switch (filter) {
      case "today":
        return tasks.filter(
          (t) => !t.done && (t.bucket === "today" || t.pinnedToToday)
        );
      case "upcoming":
        return tasks.filter((t) => !t.done && t.bucket === "upcoming");
      case "idea":
        return tasks.filter((t) => !t.done && t.bucket === "idea");
      case "done":
        return tasks
          .filter((t) => t.done)
          .sort((a, b) =>
            (b.completedDate ?? b.updatedAt).localeCompare(
              a.completedDate ?? a.updatedAt
            )
          );
    }
  }, [tasks, filter]);

  const editingTask = useMemo(
    () => tasks.find((t) => t._id === editingTaskId) ?? null,
    [tasks, editingTaskId]
  );

  const handleOpenEdit = (task: WorkTaskDTO) => {
    setEditingTaskId(task._id);
    setEditTitle(task.title);
    setEditNotes(task.notes ?? "");
    setEditLink(task.link ?? "");
    setEditBucket(task.bucket);
    setEditPinned(task.pinnedToToday);
  };

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const title = quickTitle.trim();
    if (!title) return;

    const targetBucket: WorkTaskBucket =
      filter === "upcoming"
        ? "upcoming"
        : filter === "idea"
          ? "idea"
          : "today";

    createTask.mutate({
      title,
      bucket: targetBucket,
      pinnedToToday: targetBucket === "today",
      localDate: localToday,
    });
    setQuickTitle("");
  };

  const handleToggleDone = (task: WorkTaskDTO) => {
    triggerHaptic(task.done ? "light" : "medium");
    updateTask.mutate({
      id: task._id,
      data: {
        done: !task.done,
        localDate: localToday,
      },
    });
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask) return;
    const title = editTitle.trim();
    if (!title) return;

    updateTask.mutate({
      id: editingTask._id,
      data: {
        title,
        notes: editNotes.trim(),
        link: editLink.trim(),
        bucket: editBucket,
        pinnedToToday: editPinned,
        localDate: localToday,
      },
    });
    setEditingTaskId(null);
  };

  const handleDelete = () => {
    if (!editingTask) return;
    deleteTask.mutate(editingTask);
    setEditingTaskId(null);
  };

  const quickPlaceholder =
    filter === "upcoming"
      ? "Add to Upcoming..."
      : filter === "idea"
        ? "Capture an idea..."
        : "Add to Today...";

  return (
    <div className="space-y-4">
      {/* Segmented Filter Pills */}
      <div className="grid grid-cols-4 gap-1 rounded-xl border border-[#27272A] bg-[#18181B] p-1">
        {FILTER_OPTIONS.map((opt) => {
          const active = filter === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter(opt.id)}
              className={cn(
                "flex min-h-[42px] items-center justify-center gap-1 rounded-lg px-2 text-xs font-medium transition-all active:scale-[0.97]",
                active
                  ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/40"
                  : "text-zinc-400 hover:text-zinc-200"
              )}
            >
              <span>{opt.label}</span>
              {counts[opt.id] > 0 && (
                <span
                  className={cn(
                    "font-mono text-[10px]",
                    active ? "text-indigo-300" : "text-zinc-500"
                  )}
                >
                  {counts[opt.id]}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Inline One-Tap Quick-Add Bar */}
      <form onSubmit={handleQuickAdd} className="flex gap-2">
        <Input
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder={quickPlaceholder}
          className="h-12 flex-1 rounded-xl border-[#27272A] bg-[#18181B] text-sm text-zinc-100 placeholder:text-zinc-500 select-text"
        />
        <Button
          type="submit"
          disabled={!quickTitle.trim()}
          aria-label="Add task"
          className="h-12 w-12 shrink-0 rounded-xl bg-indigo-500 text-white hover:bg-indigo-400 active:scale-[0.95]"
        >
          <Plus className="h-5 w-5" />
        </Button>
      </form>

      {/* Task List */}
      {isLoading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-14 animate-pulse rounded-xl border border-[#27272A] bg-[#18181B]"
            />
          ))}
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#27272A] bg-[#18181B]/60 p-8 text-center">
          <p className="text-sm font-medium text-zinc-300">
            Nothing in {FILTER_OPTIONS.find((f) => f.id === filter)?.label}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Use the bar above or + button to dump a task fast.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filteredTasks.map((task) => (
            <div
              key={task._id}
              onClick={() => handleOpenEdit(task)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleOpenEdit(task);
                }
              }}
              className="flex min-h-[54px] cursor-pointer items-center gap-2 rounded-xl border border-[#27272A] bg-[#18181B] px-1.5 pr-3 transition-transform duration-100 active:scale-[0.985]"
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleToggleDone(task);
                }}
                aria-label={
                  task.done ? `Uncheck ${task.title}` : `Complete ${task.title}`
                }
                className="flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-xl active:scale-[0.9]"
              >
                <span
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full border transition-colors",
                    task.done
                      ? "border-indigo-500 bg-indigo-500 text-white"
                      : "border-zinc-600 bg-[#09090B]"
                  )}
                >
                  {task.done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </span>
              </button>

              <div className="min-w-0 flex-1 py-2.5">
                <p
                  className={cn(
                    "text-sm font-medium leading-snug",
                    task.done ? "text-zinc-500 line-through" : "text-zinc-100"
                  )}
                >
                  {task.title}
                </p>
                {task.notes && (
                  <p className="mt-0.5 truncate text-xs text-zinc-500">
                    {task.notes}
                  </p>
                )}
              </div>

              {task.link && (
                <a
                  href={formatHref(task.link)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 font-mono text-[11px] text-indigo-300 hover:bg-indigo-500/20"
                >
                  <span>{getLinkLabel(task.link)}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Task Edit Bottom Sheet */}
      <BottomSheet
        open={Boolean(editingTask)}
        onOpenChange={(open) => {
          if (!open) setEditingTaskId(null);
        }}
        title="Edit Task"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-400">Title</label>
            <Input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="h-12 border-[#27272A] bg-[#09090B] text-sm text-zinc-100 select-text"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-400">Bucket</label>
            <div className="grid grid-cols-3 gap-2">
              {WORK_TASK_BUCKETS.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setEditBucket(b)}
                  className={cn(
                    "min-h-[44px] rounded-xl border text-xs font-medium capitalize transition-all active:scale-[0.97]",
                    editBucket === b
                      ? "border-indigo-500/50 bg-indigo-500/15 text-indigo-300"
                      : "border-[#27272A] bg-[#09090B] text-zinc-400"
                  )}
                >
                  {b === "idea" ? "Ideas" : b}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEditPinned((v) => !v)}
            className={cn(
              "flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3.5 text-xs font-medium transition-all active:scale-[0.98]",
              editPinned
                ? "border-indigo-500/50 bg-indigo-500/15 text-indigo-300"
                : "border-[#27272A] bg-[#09090B] text-zinc-400"
            )}
          >
            <span className="flex items-center gap-2">
              <Pin className="h-3.5 w-3.5" />
              Pin to Today&apos;s Focus
            </span>
            <span className="font-mono">{editPinned ? "Pinned" : "Off"}</span>
          </button>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-400">
              PR / Ticket Link
            </label>
            <div className="flex gap-2">
              <Input
                value={editLink}
                onChange={(e) => setEditLink(e.target.value)}
                placeholder="https://..."
                className="h-11 flex-1 border-[#27272A] bg-[#09090B] text-sm text-zinc-100 select-text"
              />
              {editLink.trim() && (
                <a
                  href={formatHref(editLink)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#27272A] bg-[#09090B] text-indigo-400"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-400">Notes</label>
            <Textarea
              value={editNotes}
              onChange={(e) => setEditNotes(e.target.value)}
              placeholder="Context, links, or checklist..."
              rows={4}
              className="border-[#27272A] bg-[#09090B] text-sm text-zinc-100 select-text"
            />
          </div>

          <div className="flex gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={handleDelete}
              className="min-h-[48px] rounded-xl border-red-500/30 bg-red-500/10 px-4 text-red-400 hover:bg-red-500/20"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
            <Button
              type="submit"
              disabled={!editTitle.trim()}
              className="min-h-[48px] flex-1 rounded-xl bg-indigo-500 text-sm font-semibold text-white hover:bg-indigo-400 active:scale-[0.98]"
            >
              Save Changes
            </Button>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
}
