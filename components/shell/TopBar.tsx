"use client";

import { Command, Layers, Plus, RefreshCw, WifiOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { DeepWorkTimer } from "@/components/DeepWorkTimer";
import { InstallPrompt } from "@/components/InstallPrompt";
import { Button } from "@/components/ui/button";
import type { ContextMode } from "@/models/User";
import { CONTEXT_MODE_OPTIONS } from "./navigation";

interface TopBarProps {
  formattedDate: string;
  contextMode: ContextMode;
  onChangeContextMode: (mode: ContextMode) => void;
  onOpenQuickAdd: () => void;
  isOnline: boolean;
  isSyncing: boolean;
  pendingCount: number;
}

export function TopBar({
  formattedDate,
  contextMode,
  onChangeContextMode,
  onOpenQuickAdd,
  isOnline,
  isSyncing,
  pendingCount,
}: TopBarProps) {
  const showOfflinePill = !isOnline;
  const showSyncingPill = isOnline && (pendingCount > 0 || isSyncing);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-[#27272A] bg-[#09090B]/90 px-4 backdrop-blur-md lg:px-6">
      {/* Left: Mobile brand + mono date + Timer Pill + Offline/Sync indicator */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex items-center gap-2 lg:hidden">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#27272A] bg-[#18181B]">
            <Layers className="h-4 w-4 text-zinc-100" />
          </span>
          <span className="text-sm font-semibold tracking-tight text-zinc-100">
            DayStack
          </span>
        </div>

        <div className="hidden sm:flex items-center gap-2 rounded-md border border-[#27272A] bg-[#18181B] px-2.5 py-1">
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              isOnline ? "bg-emerald-400" : "bg-amber-400"
            )}
          />
          <time className="font-mono text-xs font-medium tracking-tight text-zinc-200">
            {formattedDate}
          </time>
        </div>

        {showOfflinePill && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[11px] text-amber-300">
            <WifiOff className="h-3 w-3" />
            <span>Offline</span>
            {pendingCount > 0 && <span>({pendingCount})</span>}
          </span>
        )}

        {showSyncingPill && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-800/80 px-2.5 py-0.5 font-mono text-[11px] text-zinc-200">
            <RefreshCw className="h-3 w-3 animate-spin text-emerald-400" />
            <span>Syncing ({pendingCount})...</span>
          </span>
        )}

        <DeepWorkTimer variant="header" />
      </div>

      {/* Right: Mobile install + Context mode pill selector + Cmd+K Quick Add */}
      <div className="flex items-center gap-2">
        <InstallPrompt variant="compact" />

        <div
          role="group"
          aria-label="Context mode"
          className="flex items-center rounded-full border border-[#27272A] bg-[#18181B] p-0.5"
        >
          {CONTEXT_MODE_OPTIONS.map((option) => {
            const active = contextMode === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => onChangeContextMode(option.value)}
                title={option.hint}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors",
                  active
                    ? "bg-zinc-800 text-zinc-50 shadow-xs"
                    : "text-zinc-400 hover:text-zinc-200"
                )}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    active ? option.dotClass : "bg-zinc-600"
                  )}
                />
                <span className="hidden xl:inline">{option.label}</span>
                <span className="hidden md:inline xl:hidden">
                  {option.label.split(" ")[0]}
                </span>
                <span className="md:hidden">{option.label.slice(0, 1)}</span>
              </button>
            );
          })}
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={onOpenQuickAdd}
          className="hidden sm:inline-flex h-8 items-center gap-2 border-[#27272A] bg-[#18181B] px-2.5 text-xs text-zinc-300 hover:bg-zinc-800 hover:text-zinc-50"
        >
          <Plus className="h-3.5 w-3.5 text-zinc-400" />
          <span className="hidden lg:inline">Quick Add</span>
          <kbd className="inline-flex items-center gap-0.5 rounded border border-[#27272A] bg-[#09090B] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
            <Command className="h-2.5 w-2.5" />K
          </kbd>
        </Button>
      </div>
    </header>
  );
}
