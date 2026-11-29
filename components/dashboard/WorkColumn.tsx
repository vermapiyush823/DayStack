"use client";

import { useState } from "react";
import {
  Check,
  ClipboardCopy,
  Moon,
  Play,
  Plus,
  Star,
  Sun,
  Target,
  Timer,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ShutdownModal } from "@/components/ShutdownModal";
import { useUserPreferences } from "@/hooks/useUserPreferences";
import {
  useCreateWorkTask,
  useDeleteWorkTask,
  useUpdateWorkTask,
  useWorkTasks,
  type WorkTaskDTO,
} from "@/hooks/useWorkTasks";
import type { WorkTaskStatus } from "@/models/WorkTask";
import { useTimerStore } from "@/store/useTimerStore";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface WorkColumnProps {
  todayIso: string;
}

const STATUS_CYCLE: Record<WorkTaskStatus, WorkTaskStatus> = {
  todo: "doing",
  doing: "blocked",
  blocked: "done",
  done: "todo",
};

const STATUS_META: Record<
  WorkTaskStatus,
  { label: string; badgeClass: string }
> = {
  todo: {
    label: "Todo",
    badgeClass: "border-zinc-700 bg-zinc-800/80 text-zinc-300",
  },
  doing: {
    label: "Doing",
    badgeClass: "border-indigo-500/40 bg-indigo-500/15 text-indigo-300",
  },
  blocked: {
    label: "Blocked",
    badgeClass: "border-rose-500/40 bg-rose-500/15 text-rose-300",
  },
  done: {
    label: "Done",
    badgeClass: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  },
};

export function WorkColumn({ todayIso }: WorkColumnProps) {
  const { data, isLoading } = useWorkTasks(todayIso);
  const { data: preferences } = useUserPreferences();
  const createTask = useCreateWorkTask(todayIso);
  const updateTask = useUpdateWorkTask(todayIso);
  const deleteTask = useDeleteWorkTask(todayIso);

  const {
    activeTaskId,
    isRunning,
    afterHoursDate,
    startFocusSession,
    setAfterHoursDate,
  } = useTimerStore();

  const [newTitle, setNewTitle] = useState("");
  const [pinNewAsTopThree, setPinNewAsTopThree] = useState(false);
  const [shutdownOpen, setShutdownOpen] = useState(false);

  const isAfterHours = afterHoursDate === todayIso;
  const defaultFocusMins = preferences?.defaultTimerMinutes ?? 50;

  const tasks = data?.tasks ?? [];
  const yesterdayDone = data?.yesterdayCompletedTasks ?? [];
  const topThreeTasks = tasks.filter((t) => t.isTopThree);
  const regularTasks = tasks.filter((t) => !t.isTopThree);
  const completedTodayCount = tasks.filter((t) => t.status === "done").length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;

    if (pinNewAsTopThree && topThreeTasks.length >= 3) {
      toast.warning("Top 3 limit reached — unstar a priority first.");
      return;
    }

    createTask.mutate({
      title: trimmed,
      isTopThree: pinNewAsTopThree,
    });
    setNewTitle("");
    setPinNewAsTopThree(false);
  };

  const handleToggleComplete = (task: WorkTaskDTO) => {
    const nextStatus: WorkTaskStatus =
      task.status === "done" ? "todo" : "done";
    updateTask.mutate({ id: task._id, data: { status: nextStatus } });
  };

  const handleCycleStatus = (task: WorkTaskDTO) => {
    const nextStatus = STATUS_CYCLE[task.status];
    updateTask.mutate({ id: task._id, data: { status: nextStatus } });
  };

  const handleToggleTopThree = (task: WorkTaskDTO) => {
    if (!task.isTopThree && topThreeTasks.length >= 3) {
      toast.warning("You can only pin up to 3 Top Priorities per day.");
      return;
    }
    updateTask.mutate({
      id: task._id,
      data: { isTopThree: !task.isTopThree },
    });
  };

  const handleStartFocus = (task: WorkTaskDTO) => {
    startFocusSession(task._id, task.title, defaultFocusMins);
    toast.success(`Focus timer started (${defaultFocusMins}m): ${task.title}`);
  };

  const handleCopyStandup = async () => {
    const activeToday = tasks.filter(
      (t) => t.status === "doing" || t.status === "blocked"
    );
    const blockedToday = tasks.filter((t) => t.status === "blocked");
    const doingToday = tasks.filter((t) => t.status === "doing");

    const lines: string[] = [
      `**Standup — ${todayIso}**`,
      "",
      "**Yesterday (Done):**",
      ...(yesterdayDone.length > 0
        ? yesterdayDone.map((t) => `- ${t.title}`)
        : ["- _No completed tasks logged yesterday_"]),
      "",
      "**Today (In Progress):**",
      ...(doingToday.length > 0
        ? doingToday.map((t) => `- ${t.title}`)
        : activeToday.length === 0
          ? ["- _No tasks marked Doing yet_"]
          : []),
    ];

    if (blockedToday.length > 0) {
      lines.push(
        "",
        "**Blockers:**",
        ...blockedToday.map((t) => `- [Blocked] ${t.title}`)
      );
    }

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      toast.success("Standup copied to clipboard");
    } catch {
      toast.error("Could not access clipboard");
    }
  };

  const renderTaskRow = (task: WorkTaskDTO, isPinned = false) => {
    const isDone = task.status === "done";
    const statusInfo = STATUS_META[task.status];
    const isFocusedTask = activeTaskId === task._id;

    return (
      <div
        key={task._id}
        className={cn(
          "group flex items-center gap-1.5 rounded-lg border px-2 py-2 transition-colors",
          isFocusedTask && isRunning
            ? "border-indigo-400/60 bg-indigo-500/10"
            : isPinned
              ? "border-indigo-500/30 bg-indigo-500/[0.06]"
              : "border-[#27272A] bg-[#09090B]/70 hover:border-zinc-700"
        )}
      >
        <button
          type="button"
          onClick={() => handleToggleComplete(task)}
          aria-label={isDone ? "Mark task incomplete" : "Mark task complete"}
          className={cn(
            "flex min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 lg:h-6 lg:w-6 shrink-0 items-center justify-center rounded-md border transition-colors",
            isDone
              ? "border-indigo-500 bg-indigo-500 text-white"
              : "border-zinc-700 bg-[#18181B] text-transparent hover:border-indigo-400"
          )}
        >
          <Check className="h-3.5 w-3.5" />
        </button>

        <div className="min-w-0 flex-1">
          <span
            className={cn(
              "block truncate text-sm",
              isDone ? "text-zinc-500 line-through" : "text-zinc-100"
            )}
            title={task.title}
          >
            {task.title}
          </span>
          {task.focusedMinutes > 0 && (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] text-indigo-300/80">
              <Timer className="h-2.5 w-2.5" />
              {task.focusedMinutes}m
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => handleStartFocus(task)}
          aria-label={`Start focus timer for ${task.title}`}
          title={`Start ${defaultFocusMins}m Focus Session`}
          className={cn(
            "flex min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 lg:h-7 lg:w-7 shrink-0 items-center justify-center rounded-md transition-colors",
            isFocusedTask && isRunning
              ? "bg-indigo-500/20 text-indigo-300"
              : "text-zinc-500 hover:bg-indigo-500/15 hover:text-indigo-300"
          )}
        >
          <Play className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => handleCycleStatus(task)}
          title="Click to cycle status"
          className={cn(
            "min-h-[44px] lg:min-h-0 inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium transition-opacity hover:opacity-85",
            statusInfo.badgeClass
          )}
        >
          {statusInfo.label}
        </button>

        <button
          type="button"
          onClick={() => handleToggleTopThree(task)}
          aria-label={
            task.isTopThree ? "Remove from Top 3" : "Pin to Top 3"
          }
          title={task.isTopThree ? "Unpin from Top 3" : "Pin to Top 3"}
          className={cn(
            "flex min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 lg:h-7 lg:w-7 shrink-0 items-center justify-center rounded-md transition-colors",
            task.isTopThree
              ? "text-indigo-400 hover:bg-indigo-500/15"
              : "text-zinc-600 hover:bg-zinc-800 hover:text-zinc-300"
          )}
        >
          <Star
            className={cn("h-3.5 w-3.5", task.isTopThree && "fill-indigo-400")}
          />
        </button>

        <button
          type="button"
          onClick={() => deleteTask.mutate(task)}
          aria-label="Delete task"
          className="flex min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 lg:h-7 lg:w-7 shrink-0 items-center justify-center rounded-md text-zinc-600 transition-colors hover:bg-rose-500/10 hover:text-rose-400 lg:opacity-0 lg:group-hover:opacity-100"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  };

  return (
    <section
      aria-label="Work Pillar"
      className={cn("space-y-4 transition-opacity", isAfterHours && "opacity-75")}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--pillar-work)]" />
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-200">
            Work
          </h2>
          <Badge
            variant="outline"
            className="border-indigo-500/30 bg-indigo-500/10 font-mono text-[11px] text-indigo-300"
          >
            {topThreeTasks.length} / 3 Top
          </Badge>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopyStandup}
            className="min-h-[44px] lg:min-h-0 lg:h-7 gap-1.5 border-[#27272A] bg-[#18181B] px-2 text-xs text-zinc-300 hover:bg-zinc-800 hover:text-zinc-50"
          >
            <ClipboardCopy className="h-3.5 w-3.5 text-[var(--pillar-work)]" />
            <span className="hidden sm:inline">Standup</span>
          </Button>
          {!isAfterHours && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShutdownOpen(true)}
              className="min-h-[44px] lg:min-h-0 lg:h-7 gap-1.5 border-[#27272A] bg-[#18181B] px-2 text-xs text-zinc-300 hover:bg-zinc-800 hover:text-zinc-50"
            >
              <Moon className="h-3.5 w-3.5 text-indigo-400" />
              <span>Shutdown</span>
            </Button>
          )}
        </div>
      </div>

      {isAfterHours ? (
        <Card className="border border-indigo-500/25 bg-[#18181B]/70 ring-0">
          <CardContent className="flex items-center justify-between gap-3 py-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-indigo-500/30 bg-indigo-500/10">
                <Moon className="h-5 w-5 text-indigo-300" />
              </div>
              <div>
                <p className="text-sm font-semibold text-zinc-100">
                  Workday Closed
                </p>
                <p className="font-mono text-xs text-zinc-400">
                  {completedTodayCount} shipped today · After-Hours Mode
                </p>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setAfterHoursDate(null)}
              className="min-h-[44px] lg:min-h-0 gap-1.5 border-[#27272A] bg-[#09090B] text-xs text-zinc-200 hover:bg-zinc-800"
            >
              <Sun className="h-3.5 w-3.5 text-amber-300" />
              Reopen
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card className="border border-[#27272A] bg-[#18181B] ring-0">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-zinc-100">
              Execution Queue
            </CardTitle>
            <CardDescription className="text-xs text-zinc-400">
              Press <span className="font-mono text-zinc-300">Enter</span> to
              add · play icon starts a {defaultFocusMins}m sprint
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <form onSubmit={handleAdd} className="flex items-center gap-2">
              <Input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Add work deliverable..."
                className="h-11 lg:h-9 flex-1 border-[#27272A] bg-[#09090B] text-sm text-zinc-100 placeholder:text-zinc-600"
              />
              <button
                type="button"
                onClick={() => setPinNewAsTopThree((prev) => !prev)}
                title="Pin new task to Top 3"
                aria-label="Pin new task to Top 3"
                className={cn(
                  "flex min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 lg:h-9 lg:w-9 shrink-0 items-center justify-center rounded-lg border transition-colors",
                  pinNewAsTopThree
                    ? "border-indigo-500/50 bg-indigo-500/15 text-indigo-300"
                    : "border-[#27272A] bg-[#09090B] text-zinc-500 hover:text-zinc-300"
                )}
              >
                <Star
                  className={cn(
                    "h-4 w-4",
                    pinNewAsTopThree && "fill-indigo-400"
                  )}
                />
              </button>
              <Button
                type="submit"
                size="sm"
                disabled={!newTitle.trim()}
                className="min-h-[44px] min-w-[44px] lg:min-h-0 lg:h-9 bg-indigo-500 px-3 text-white hover:bg-indigo-600 disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </form>

            {isLoading ? (
              <div className="space-y-2">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-11 animate-pulse rounded-lg border border-[#27272A] bg-[#09090B]/60"
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2 rounded-xl border border-indigo-500/25 bg-indigo-500/[0.04] p-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-300">
                      <Target className="h-3.5 w-3.5" />
                      Top 3 Priorities
                    </span>
                    <span className="font-mono text-[11px] text-indigo-300/70">
                      {topThreeTasks.filter((t) => t.status === "done").length}/
                      {topThreeTasks.length} done
                    </span>
                  </div>

                  {topThreeTasks.length === 0 ? (
                    <p className="py-2 text-xs text-zinc-500">
                      Star up to 3 high-impact tasks to pin them here.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {topThreeTasks.map((task) => renderTaskRow(task, true))}
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  {regularTasks.length === 0 && topThreeTasks.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-[#27272A] bg-[#09090B]/50 px-4 py-6 text-center">
                      <p className="text-xs font-medium text-zinc-300">
                        No tasks queued for {todayIso}
                      </p>
                      <p className="mt-1 text-[11px] text-zinc-500">
                        Add your first deliverable above or press{" "}
                        <span className="font-mono text-zinc-300">Cmd+K</span>.
                      </p>
                    </div>
                  ) : (
                    regularTasks.map((task) => renderTaskRow(task, false))
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <ShutdownModal
        open={shutdownOpen}
        onOpenChange={setShutdownOpen}
        todayIso={todayIso}
        tasks={tasks}
        onCopyStandup={handleCopyStandup}
      />
    </section>
  );
}
