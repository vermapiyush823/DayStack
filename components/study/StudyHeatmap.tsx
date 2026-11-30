"use client";

import { useMemo, useRef, useState } from "react";
import { format, parseISO, subDays } from "date-fns";
import { CheckCircle2, RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";
import type { HeatmapDayData, StudyHeatmapMap } from "@/hooks/useStudyItems";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface StudyHeatmapProps {
  heatmap: StudyHeatmapMap;
  title?: string;
  description?: string;
}

const HEATMAP_DAYS = 84;

function getHeatmapCellStyle(count: number): string {
  if (count <= 0) return "bg-[#18181B] border border-[#27272A]";
  if (count === 1) return "bg-emerald-950 border border-emerald-800";
  if (count <= 3) return "bg-emerald-600 border border-emerald-500/70";
  return "bg-emerald-400 border border-emerald-300/70";
}

export function StudyHeatmap({
  heatmap,
  title = "12-Week Consistency",
  description = "Daily completions & spaced-repetition reviews (last 84 days)",
}: StudyHeatmapProps) {
  const [pinnedDate, setPinnedDate] = useState<string | null>(null);
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);
  const closeTimeoutRef = useRef<number | null>(null);

  const cells = useMemo(() => {
    const today = new Date();
    const list: { date: string; data: HeatmapDayData }[] = [];
    for (let i = HEATMAP_DAYS - 1; i >= 0; i--) {
      const dateStr = format(subDays(today, i), "yyyy-MM-dd");
      list.push({
        date: dateStr,
        data: heatmap[dateStr] ?? { count: 0, items: [] },
      });
    }
    return list;
  }, [heatmap]);

  const weeks = useMemo(() => {
    const grouped: { date: string; data: HeatmapDayData }[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      grouped.push(cells.slice(i, i + 7));
    }
    return grouped;
  }, [cells]);

  const totalCount = useMemo(
    () => cells.reduce((sum, cell) => sum + cell.data.count, 0),
    [cells]
  );

  const activeDaysCount = useMemo(
    () => cells.filter((cell) => cell.data.count > 0).length,
    [cells]
  );

  const handleMouseEnter = (dateStr: string) => {
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setHoveredDate(dateStr);
  };

  const handleMouseLeave = (dateStr: string) => {
    closeTimeoutRef.current = window.setTimeout(() => {
      setHoveredDate((prev) => (prev === dateStr ? null : prev));
    }, 100);
  };

  return (
    <Card className="border border-[#27272A] bg-[#18181B] ring-0">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm font-medium text-zinc-100">
            {title}
          </CardTitle>
          <span className="font-mono text-[11px] text-zinc-400">
            {totalCount} done · {activeDaysCount}d active
          </span>
        </div>
        <CardDescription className="text-xs text-zinc-400">
          {description}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-2.5">
        <div className="grid grid-cols-12 gap-1">
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="grid grid-rows-7 gap-1">
              {week.map((cell) => {
                const isOpen =
                  pinnedDate === cell.date || hoveredDate === cell.date;
                const formattedLabel = format(parseISO(cell.date), "MMM d");

                return (
                  <Popover
                    key={cell.date}
                    open={isOpen}
                    onOpenChange={(nextOpen) => {
                      if (!nextOpen) {
                        setPinnedDate((prev) =>
                          prev === cell.date ? null : prev
                        );
                        setHoveredDate((prev) =>
                          prev === cell.date ? null : prev
                        );
                      }
                    }}
                  >
                    <PopoverTrigger asChild>
                      <button
                        type="button"
                        aria-label={`${formattedLabel} — ${cell.data.count} done`}
                        onMouseEnter={() => handleMouseEnter(cell.date)}
                        onMouseLeave={() => handleMouseLeave(cell.date)}
                        onClick={() =>
                          setPinnedDate((prev) =>
                            prev === cell.date ? null : cell.date
                          )
                        }
                        className={cn(
                          "aspect-square w-full rounded-[3px] transition-all focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-400",
                          getHeatmapCellStyle(cell.data.count),
                          isOpen && "ring-1 ring-emerald-400"
                        )}
                      />
                    </PopoverTrigger>
                    <PopoverContent
                      side="top"
                      align="center"
                      onMouseEnter={() => handleMouseEnter(cell.date)}
                      onMouseLeave={() => handleMouseLeave(cell.date)}
                      onOpenAutoFocus={(e) => e.preventDefault()}
                      className="w-64 border border-[#27272A] bg-[#09090B] p-3 text-zinc-100 shadow-xl"
                    >
                      <div className="flex items-center justify-between border-b border-[#27272A] pb-2">
                        <span className="font-mono text-xs font-semibold text-zinc-100">
                          {formattedLabel} — {cell.data.count} done
                        </span>
                        <span className="font-mono text-[10px] text-zinc-500">
                          {cell.date}
                        </span>
                      </div>

                      {cell.data.items.length === 0 ? (
                        <p className="pt-2 text-xs text-zinc-500">
                          No study completions logged.
                        </p>
                      ) : (
                        <ul className="max-h-44 space-y-1.5 overflow-y-auto pt-2">
                          {cell.data.items.map((entry, idx) => (
                            <li
                              key={`${entry.id}-${entry.kind}-${idx}`}
                              className="flex items-start justify-between gap-2 text-xs"
                            >
                              <span className="line-clamp-2 text-zinc-200">
                                {entry.title}
                              </span>
                              <span
                                className={cn(
                                  "inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px]",
                                  entry.kind === "completed"
                                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                                    : "border-teal-400/30 bg-teal-500/10 text-teal-200"
                                )}
                              >
                                {entry.kind === "completed" ? (
                                  <>
                                    <CheckCircle2 className="h-2.5 w-2.5" />
                                    Done
                                  </>
                                ) : (
                                  <>
                                    <RotateCw className="h-2.5 w-2.5" />
                                    Reviewed
                                  </>
                                )}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </PopoverContent>
                  </Popover>
                );
              })}
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end gap-1.5 font-mono text-[10px] text-zinc-500">
          <span>Less</span>
          <span className="h-2.5 w-2.5 rounded-[2px] border border-[#27272A] bg-[#18181B]" />
          <span className="h-2.5 w-2.5 rounded-[2px] border border-emerald-800 bg-emerald-950" />
          <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-600" />
          <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-400" />
          <span>More</span>
        </div>
      </CardContent>
    </Card>
  );
}
