"use client";

import { useEffect, useRef } from "react";
import { format } from "date-fns";
import {
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  Timer,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useUpdateStudyItem } from "@/hooks/useStudyItems";
import { useUserPreferences } from "@/hooks/useUserPreferences";
import { useUpdateWorkTask } from "@/hooks/useWorkTasks";
import { useTimerStore } from "@/store/useTimerStore";

function playCompletionChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5 -> E5 -> G5

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(0.001, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.12 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.5);
    });
  } catch {
    // Ignore browser audio autoplay restrictions
  }
}

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function DeepWorkTimer({ variant = "header" }: { variant?: "header" | "mobile" }) {
  const todayIso = format(new Date(), "yyyy-MM-dd");
  const { data: preferences } = useUserPreferences();
  const updateTask = useUpdateWorkTask(todayIso);
  const updateStudyItem = useUpdateStudyItem();

  const {
    activeTaskId,
    activeTaskTitle,
    activeTargetType,
    durationMinutes,
    remainingSeconds,
    isRunning,
    mode,
    toggleRunning,
    pauseTimer,
    resetTimer,
    tick,
    switchMode,
    clearSession,
  } = useTimerStore();

  const completionHandledRef = useRef(false);
  const defaultFocusMins = preferences?.defaultTimerMinutes ?? 50;

  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(() => {
      tick();
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isRunning, tick]);

  useEffect(() => {
    if (remainingSeconds > 0) {
      completionHandledRef.current = false;
      return;
    }

    if (remainingSeconds === 0 && isRunning && !completionHandledRef.current) {
      completionHandledRef.current = true;
      pauseTimer();
      playCompletionChime();

      if (mode === "focus") {
        const loggedMins = Math.max(1, durationMinutes);
        if (activeTaskId) {
          if (activeTargetType === "study") {
            updateStudyItem.mutate({
              id: activeTaskId,
              data: { incrementFocusedMinutes: loggedMins },
            });
          } else {
            updateTask.mutate({
              id: activeTaskId,
              data: { incrementFocusedMinutes: loggedMins },
            });
          }
          toast.success(
            `Focus block complete! +${loggedMins}m logged on "${activeTaskTitle ?? "Task"}"`
          );
        } else {
          toast.success(`Focus block (${loggedMins}m) complete!`);
        }
        switchMode("break", 10);
      } else {
        toast.success("Break finished — ready for next focus sprint.");
        switchMode("focus", defaultFocusMins);
      }
    }
  }, [
    remainingSeconds,
    isRunning,
    mode,
    durationMinutes,
    activeTaskId,
    activeTaskTitle,
    activeTargetType,
    defaultFocusMins,
    pauseTimer,
    updateTask,
    updateStudyItem,
    switchMode,
  ]);

  const handleCompleteEarly = () => {
    const elapsedSeconds = Math.max(
      0,
      durationMinutes * 60 - remainingSeconds
    );
    const elapsedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));

    if (mode === "focus" && activeTaskId) {
      if (activeTargetType === "study") {
        updateStudyItem.mutate({
          id: activeTaskId,
          data: { incrementFocusedMinutes: elapsedMinutes },
        });
      } else {
        updateTask.mutate({
          id: activeTaskId,
          data: { incrementFocusedMinutes: elapsedMinutes },
        });
      }
      toast.success(
        `Logged +${elapsedMinutes}m focused on "${activeTaskTitle ?? "Task"}"`
      );
    } else {
      toast.success("Session finished early");
    }
    playCompletionChime();
    clearSession(defaultFocusMins);
  };

  const hasActiveSession =
    Boolean(activeTaskId) ||
    isRunning ||
    remainingSeconds !== durationMinutes * 60;

  if (variant === "mobile") {
    if (!hasActiveSession) return null;
    return (
      <div className="fixed inset-x-3 bottom-[76px] z-30 flex items-center justify-between gap-2 rounded-xl border border-indigo-500/40 bg-[#18181B]/95 px-3 py-2 shadow-lg backdrop-blur-md lg:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <Timer className="h-4 w-4 shrink-0 text-indigo-400" />
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-zinc-100">
              {activeTaskTitle || (mode === "break" ? "Break" : "Deep Work")}
            </p>
            <p className="font-mono text-xs text-indigo-300">
              {formatClock(remainingSeconds)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggleRunning}
            aria-label={isRunning ? "Pause timer" : "Start timer"}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-indigo-500 text-white"
          >
            {isRunning ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={handleCompleteEarly}
            aria-label="Complete early"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#27272A] bg-[#09090B] text-emerald-400"
          >
            <CheckCircle2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "hidden md:flex items-center gap-1.5 rounded-full border px-2.5 py-1 transition-colors",
        isRunning
          ? "border-indigo-500/50 bg-indigo-500/10"
          : "border-[#27272A] bg-[#18181B]"
      )}
    >
      <Timer
        className={cn(
          "h-3.5 w-3.5 shrink-0",
          mode === "break"
            ? "text-emerald-400"
            : isRunning
              ? "text-indigo-400"
              : "text-zinc-400"
        )}
      />

      {activeTaskTitle && (
        <span
          className="max-w-[120px] truncate text-[11px] font-medium text-zinc-200"
          title={activeTaskTitle}
        >
          {activeTaskTitle}
        </span>
      )}

      <span className="font-mono text-xs font-semibold tabular-nums text-zinc-100">
        {formatClock(remainingSeconds)}
      </span>

      <button
        type="button"
        onClick={toggleRunning}
        aria-label={isRunning ? "Pause timer" : "Resume timer"}
        title={isRunning ? "Pause" : "Start"}
        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-zinc-200 hover:bg-zinc-800"
      >
        {isRunning ? (
          <Pause className="h-3 w-3" />
        ) : (
          <Play className="h-3 w-3" />
        )}
      </button>

      <button
        type="button"
        onClick={() =>
          resetTimer(mode === "break" ? 10 : defaultFocusMins)
        }
        aria-label="Reset timer"
        title="Reset timer"
        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
      >
        <RotateCcw className="h-3 w-3" />
      </button>

      {hasActiveSession && (
        <>
          <button
            type="button"
            onClick={handleCompleteEarly}
            aria-label="Complete early"
            title="Complete Early & Log Minutes"
            className="inline-flex h-6 w-6 items-center justify-center rounded-full text-emerald-400 hover:bg-emerald-500/15"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => clearSession(defaultFocusMins)}
            aria-label="Clear timer session"
            title="Clear session"
            className="inline-flex h-6 w-6 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
          >
            <X className="h-3 w-3" />
          </button>
        </>
      )}
    </div>
  );
}
