"use client";

import { Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { RolloverBanner } from "@/components/RolloverBanner";
import { useDayStackShell } from "@/components/shell/AppShell";
import { Badge } from "@/components/ui/badge";
import { WorkColumn } from "./WorkColumn";
import { StudyColumn } from "./StudyColumn";
import { FitnessColumn } from "./FitnessColumn";

interface BentoDashboardProps {
  todayIso: string;
}

export function BentoDashboard({ todayIso }: BentoDashboardProps) {
  const { contextMode, mobileTab } = useDayStackShell();

  const showWork = mobileTab === "today" || mobileTab === "work";
  const showStudy = mobileTab === "today" || mobileTab === "study";
  const showFitness = mobileTab === "today" || mobileTab === "fitness";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-50 sm:text-2xl">
            Today&apos;s Stack
          </h1>
          <p className="text-sm text-zinc-400">
            Unified execution across Work, Study, and Fitness.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {contextMode === "crunch" && (
            <Badge
              variant="outline"
              className="gap-1 border-indigo-500/40 bg-indigo-500/15 font-mono text-xs text-indigo-300"
            >
              <Zap className="h-3 w-3" />
              Crunch Mode
            </Badge>
          )}
          <Badge
            variant="outline"
            className="border-[#27272A] bg-[#18181B] font-mono text-xs text-zinc-300"
          >
            {todayIso}
          </Badge>
          <Badge
            variant="outline"
            className="border-[#27272A] bg-[#18181B] font-mono text-xs uppercase text-zinc-400"
          >
            mode:{contextMode}
          </Badge>
        </div>
      </div>

      {/* Smart Rollover Banner (auto-hides when 0 unfinished past tasks) */}
      <RolloverBanner todayIso={todayIso} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className={cn(!showWork && "hidden lg:block")}>
          <WorkColumn todayIso={todayIso} />
        </div>
        <div className={cn(!showStudy && "hidden lg:block")}>
          <StudyColumn todayIso={todayIso} />
        </div>
        <div className={cn(!showFitness && "hidden lg:block")}>
          <FitnessColumn todayIso={todayIso} />
        </div>
      </div>
    </div>
  );
}
