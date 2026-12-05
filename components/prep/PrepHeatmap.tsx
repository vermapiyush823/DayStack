"use client";

import { useMemo, useState } from "react";
import { format, parseISO, subDays } from "date-fns";
import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { HeatmapDayData, StudyHeatmapMap } from "@/hooks/useStudyItems";
import { BottomSheet } from "@/components/ui/bottom-sheet";

interface PrepHeatmapProps {
  heatmap: StudyHeatmapMap;
}

const HEATMAP_DAYS = 84;

function getCellStyle(count: number): string {
  if (count <= 0) return "bg-[#09090B] border border-[#27272A]";
  if (count === 1) return "bg-emerald-950 border border-emerald-800";
  if (count <= 3) return "bg-emerald-600 border border-emerald-500/70";
  return "bg-emerald-400 border border-emerald-300/70";
}

export function PrepHeatmap({ heatmap }: PrepHeatmapProps) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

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

  const selectedData = selectedDate
    ? (heatmap[selectedDate] ?? { count: 0, items: [] })
    : null;

  return (
    <>
      <section className="space-y-3 rounded-2xl border border-[#27272A] bg-[#18181B] p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              12-Week Prep Consistency
            </h2>
            <p className="text-xs text-zinc-500">Tap any square for details</p>
          </div>
          <span className="font-mono text-xs text-emerald-400">
            {totalCount} done · {activeDaysCount}d
          </span>
        </div>

        <div className="grid grid-cols-12 gap-1">
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="grid grid-rows-7 gap-1">
              {week.map((cell) => (
                <button
                  key={cell.date}
                  type="button"
                  aria-label={`${cell.date}: ${cell.data.count} completed`}
                  onClick={() => setSelectedDate(cell.date)}
                  className={cn(
                    "aspect-square w-full rounded-[3px] transition-transform duration-100 active:scale-[0.85]",
                    getCellStyle(cell.data.count),
                    selectedDate === cell.date && "ring-1 ring-emerald-400"
                  )}
                />
              ))}
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end gap-1.5 font-mono text-[10px] text-zinc-500">
          <span>Less</span>
          <span className="h-2.5 w-2.5 rounded-[2px] border border-[#27272A] bg-[#09090B]" />
          <span className="h-2.5 w-2.5 rounded-[2px] border border-emerald-800 bg-emerald-950" />
          <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-600" />
          <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-400" />
          <span>More</span>
        </div>
      </section>

      <BottomSheet
        open={Boolean(selectedDate)}
        onOpenChange={(open) => {
          if (!open) setSelectedDate(null);
        }}
        title={
          selectedDate
            ? format(parseISO(selectedDate), "EEE, MMM d, yyyy")
            : ""
        }
        description={
          selectedData
            ? `${selectedData.count} item${selectedData.count === 1 ? "" : "s"} completed`
            : undefined
        }
      >
        {selectedData && selectedData.items.length === 0 ? (
          <p className="py-4 text-center text-xs text-zinc-500">
            No prep items completed on this day.
          </p>
        ) : (
          <ul className="space-y-2">
            {(selectedData?.items ?? []).map((entry, idx) => (
              <li
                key={`${entry.id}-${idx}`}
                className="flex items-center gap-2.5 rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-3 text-sm text-zinc-100"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>{entry.title}</span>
              </li>
            ))}
          </ul>
        )}
      </BottomSheet>
    </>
  );
}
