"use client";

import { useState } from "react";
import { addDays, format, parseISO } from "date-fns";
import {
  CheckCircle2,
  ClipboardCopy,
  Moon,
  Sparkles,
  Target,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useCreateWorkTask, type WorkTaskDTO } from "@/hooks/useWorkTasks";
import { useTimerStore } from "@/store/useTimerStore";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ShutdownModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  todayIso: string;
  tasks: WorkTaskDTO[];
  onCopyStandup: () => Promise<void>;
}

export function ShutdownModal({
  open,
  onOpenChange,
  todayIso,
  tasks,
  onCopyStandup,
}: ShutdownModalProps) {
  const tomorrowIso = format(addDays(parseISO(todayIso), 1), "yyyy-MM-dd");
  const createTomorrowTask = useCreateWorkTask(tomorrowIso);
  const setAfterHoursDate = useTimerStore((s) => s.setAfterHoursDate);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [topThreeInputs, setTopThreeInputs] = useState<[string, string, string]>([
    "",
    "",
    "",
  ]);
  const [savingTomorrow, setSavingTomorrow] = useState(false);

  const completedToday = tasks.filter((t) => t.status === "done");
  const totalFocused = tasks.reduce(
    (sum, t) => sum + (t.focusedMinutes ?? 0),
    0
  );

  const handleSaveTomorrowAndNext = async () => {
    const titles = topThreeInputs.map((s) => s.trim()).filter(Boolean);
    if (titles.length > 0) {
      setSavingTomorrow(true);
      try {
        await Promise.all(
          titles.slice(0, 3).map((title) =>
            createTomorrowTask.mutateAsync({
              title,
              scheduledDate: tomorrowIso,
              isTopThree: true,
              status: "todo",
            })
          )
        );
        toast.success(`Pinned ${titles.length} priorities for ${tomorrowIso}`);
        setTopThreeInputs(["", "", ""]);
      } catch {
        // Error toast handled in mutation hook
      } finally {
        setSavingTomorrow(false);
      }
    }
    setStep(3);
  };

  const handleFinishShutdown = () => {
    setAfterHoursDate(todayIso);
    onOpenChange(false);
    setStep(1);
    toast.success("Workday closed — Study & Fitness are in focus tonight.");
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        onOpenChange(nextOpen);
        if (!nextOpen) setStep(1);
      }}
    >
      <DialogContent className="border border-[#27272A] bg-[#18181B] text-zinc-100 sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center justify-between pr-6">
            <DialogTitle className="flex items-center gap-2 text-base font-semibold text-zinc-50">
              <Moon className="h-4 w-4 text-indigo-400" />
              Workday Shutdown Ritual
            </DialogTitle>
            <Badge
              variant="outline"
              className="border-indigo-500/30 bg-indigo-500/10 font-mono text-[11px] text-indigo-300"
            >
              Step {step} / 3
            </Badge>
          </div>
          <DialogDescription className="text-xs text-zinc-400">
            Wrap up today cleanly, queue tomorrow&apos;s Top 3, and switch to
            After-Hours mode.
          </DialogDescription>
        </DialogHeader>

        {/* Step Indicator */}
        <div className="grid grid-cols-3 gap-1.5">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={cn(
                "h-1 rounded-full transition-colors",
                step >= idx ? "bg-indigo-500" : "bg-zinc-800"
              )}
            />
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-4 py-1">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                1. Today&apos;s Recap ({completedToday.length} shipped ·{" "}
                {totalFocused}m focused)
              </p>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={onCopyStandup}
                className="gap-1.5 border-[#27272A] bg-[#09090B] text-xs text-zinc-200 hover:bg-zinc-800"
              >
                <ClipboardCopy className="h-3 w-3 text-indigo-400" />
                Copy Standup
              </Button>
            </div>

            <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-lg border border-[#27272A] bg-[#09090B]/70 p-3">
              {completedToday.length === 0 ? (
                <p className="py-3 text-center text-xs text-zinc-500">
                  No tasks marked Done yet today.
                </p>
              ) : (
                completedToday.map((task) => (
                  <div
                    key={task._id}
                    className="flex items-center gap-2 text-xs text-zinc-200"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span className="truncate">{task.title}</span>
                  </div>
                ))
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                onClick={() => setStep(2)}
                className="bg-indigo-500 text-white hover:bg-indigo-600"
              >
                Next: Tomorrow&apos;s Top 3
              </Button>
            </DialogFooter>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4 py-1">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-indigo-400" />
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                2. Tomorrow&apos;s Top 3 ({tomorrowIso})
              </p>
            </div>

            <div className="space-y-2.5">
              {[0, 1, 2].map((index) => (
                <div key={index} className="space-y-1">
                  <Label
                    htmlFor={`tomorrow-top-${index}`}
                    className="font-mono text-[11px] text-zinc-400"
                  >
                    Priority #{index + 1}
                  </Label>
                  <Input
                    id={`tomorrow-top-${index}`}
                    value={topThreeInputs[index]}
                    onChange={(e) => {
                      const next: [string, string, string] = [
                        ...topThreeInputs,
                      ] as [string, string, string];
                      next[index] = e.target.value;
                      setTopThreeInputs(next);
                    }}
                    placeholder={`Tomorrow priority #${index + 1} (optional)`}
                    className="h-9 border-[#27272A] bg-[#09090B] text-xs text-zinc-100"
                  />
                </div>
              ))}
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setStep(1)}
                className="text-zinc-400 hover:bg-zinc-800"
              >
                Back
              </Button>
              <Button
                type="button"
                disabled={savingTomorrow}
                onClick={handleSaveTomorrowAndNext}
                className="bg-indigo-500 text-white hover:bg-indigo-600"
              >
                {savingTomorrow ? "Saving..." : "Save & Continue"}
              </Button>
            </DialogFooter>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4 py-2 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-indigo-500/30 bg-indigo-500/10">
              <Sparkles className="h-5 w-5 text-indigo-400" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-zinc-100">
                Ready to enter After-Hours Mode
              </p>
              <p className="text-xs text-zinc-400">
                Your Work column will collapse into a calm closed banner so you
                can focus on Study and Fitness tonight.
              </p>
            </div>
            <DialogFooter className="gap-2 sm:justify-center">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setStep(2)}
                className="text-zinc-400 hover:bg-zinc-800"
              >
                Back
              </Button>
              <Button
                type="button"
                onClick={handleFinishShutdown}
                className="gap-1.5 bg-zinc-50 text-zinc-950 hover:bg-zinc-200"
              >
                <Moon className="h-3.5 w-3.5" />
                Close Workday
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
