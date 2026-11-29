"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Archive,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Trash2,
} from "lucide-react";
import {
  useRolloverAction,
  useRolloverTasks,
} from "@/hooks/useRolloverTasks";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface RolloverBannerProps {
  todayIso: string;
}

export function RolloverBanner({ todayIso }: RolloverBannerProps) {
  const { data } = useRolloverTasks();
  const rolloverAction = useRolloverAction(todayIso);
  const [collapsed, setCollapsed] = useState(false);

  const tasks = data?.tasks ?? [];
  if (tasks.length === 0) {
    return null;
  }

  return (
    <div className="rounded-xl border border-amber-500/35 bg-amber-500/[0.06] px-4 py-3 text-zinc-100">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          className="flex min-h-[44px] lg:min-h-0 items-center gap-2.5 text-left"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
          <span className="text-sm font-medium text-amber-100">
            Smart Rollover
          </span>
          <Badge
            variant="outline"
            className="border-amber-500/40 bg-amber-500/15 font-mono text-[11px] text-amber-300"
          >
            {tasks.length} unfinished
          </Badge>
          {collapsed ? (
            <ChevronDown className="h-4 w-4 text-amber-300/70" />
          ) : (
            <ChevronUp className="h-4 w-4 text-amber-300/70" />
          )}
        </button>

        <Button
          type="button"
          size="sm"
          onClick={() => rolloverAction.mutate({ action: "move_all_today" })}
          className="min-h-[44px] lg:min-h-0 lg:h-7 gap-1.5 bg-amber-500 text-xs font-medium text-zinc-950 hover:bg-amber-400"
        >
          <ArrowRight className="h-3.5 w-3.5" />
          Move All to Today
        </Button>
      </div>

      {!collapsed && (
        <div className="mt-3 space-y-1.5">
          {tasks.map((task) => (
            <div
              key={task._id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/20 bg-[#09090B]/70 px-3 py-2"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-zinc-100 sm:text-sm">
                  {task.title}
                </p>
                {task.scheduledDate && (
                  <p className="font-mono text-[11px] text-amber-300/70">
                    From {task.scheduledDate}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() =>
                    rolloverAction.mutate({
                      taskId: task._id,
                      action: "move_today",
                    })
                  }
                  className="min-h-[44px] lg:min-h-0 lg:h-7 border-indigo-500/40 bg-indigo-500/10 px-2.5 text-xs text-indigo-300 hover:bg-indigo-500/20"
                >
                  Today
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() =>
                    rolloverAction.mutate({
                      taskId: task._id,
                      action: "backlog",
                    })
                  }
                  className="min-h-[44px] lg:min-h-0 lg:h-7 gap-1 border-[#27272A] bg-[#18181B] px-2.5 text-xs text-zinc-300 hover:bg-zinc-800"
                >
                  <Archive className="h-3 w-3" />
                  Backlog
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() =>
                    rolloverAction.mutate({
                      taskId: task._id,
                      action: "drop",
                    })
                  }
                  className="min-h-[44px] lg:min-h-0 lg:h-7 gap-1 border-rose-500/30 bg-rose-500/10 px-2.5 text-xs text-rose-300 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3 w-3" />
                  Drop
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
