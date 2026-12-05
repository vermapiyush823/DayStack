"use client";

import { useState, useSyncExternalStore } from "react";
import { Scale } from "lucide-react";
import {
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { UpdateDailyLogPayload, WeightPoint } from "@/hooks/useDailyLog";
import { Input } from "@/components/ui/input";

interface SparseWeightCardProps {
  bodyWeightKg: number | null;
  targetWeightKg: number | null;
  weightHistory: WeightPoint[];
  onUpdateLog: (payload: UpdateDailyLogPayload) => void;
}

const emptySubscribe = () => () => {};

export function SparseWeightCard({
  bodyWeightKg,
  targetWeightKg,
  weightHistory,
  onUpdateLog,
}: SparseWeightCardProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [draft, setDraft] = useState("");
  const [focused, setFocused] = useState(false);

  const displayedValue = focused
    ? draft
    : bodyWeightKg !== null && bodyWeightKg !== undefined
      ? String(bodyWeightKg)
      : "";

  const commitWeight = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      if (bodyWeightKg !== null) {
        onUpdateLog({ bodyWeightKg: null });
      }
      return;
    }
    const num = Number(trimmed);
    if (!Number.isNaN(num) && num > 0 && num < 500) {
      onUpdateLog({ bodyWeightKg: num });
    }
  };

  return (
    <section className="space-y-3 rounded-2xl border border-[#27272A] bg-[#18181B] p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Scale className="h-4 w-4 text-amber-400" />
          <div>
            <h3 className="text-sm font-semibold text-zinc-100">Body Weight</h3>
            {targetWeightKg !== null && (
              <p className="font-mono text-[10px] text-zinc-500">
                Target {targetWeightKg} kg
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Input
            type="number"
            step="0.1"
            inputMode="decimal"
            min={20}
            max={400}
            value={displayedValue}
            onFocus={() => {
              setDraft(
                bodyWeightKg !== null && bodyWeightKg !== undefined
                  ? String(bodyWeightKg)
                  : ""
              );
              setFocused(true);
            }}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => {
              setFocused(false);
              commitWeight(draft);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.currentTarget.blur();
              }
            }}
            placeholder="68.0"
            aria-label="Today's body weight"
            className="h-11 w-24 rounded-xl border-[#27272A] bg-[#09090B] text-right font-mono text-sm text-zinc-100 select-text"
          />
          <span className="font-mono text-xs text-zinc-400">kg</span>
        </div>
      </div>

      {mounted && weightHistory.length > 0 ? (
        <div className="h-32 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={weightHistory}
              margin={{ top: 8, right: 6, left: -24, bottom: 0 }}
            >
              <XAxis
                dataKey="date"
                tickFormatter={(v: string) => v.slice(5)}
                tick={{ fill: "#71717A", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={["dataMin - 1", "dataMax + 1"]}
                tick={{ fill: "#71717A", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <RechartsTooltip
                contentStyle={{
                  backgroundColor: "#09090B",
                  border: "1px solid #27272A",
                  borderRadius: "10px",
                  fontSize: "11px",
                  color: "#FAFAFA",
                }}
                formatter={(val) => [`${val} kg`, "Weight"]}
              />
              {targetWeightKg !== null && (
                <ReferenceLine
                  y={targetWeightKg}
                  stroke="#52525B"
                  strokeDasharray="3 3"
                />
              )}
              <Line
                type="monotone"
                dataKey="bodyWeightKg"
                connectNulls
                stroke="#F59E0B"
                strokeWidth={2}
                dot={{ r: 3, fill: "#F59E0B", strokeWidth: 0 }}
                activeDot={{ r: 5, fill: "#FBBF24" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-[#27272A] bg-[#09090B]/60 py-5 text-center text-xs text-zinc-500">
          Log any weigh-in to plot your sparse trendline.
        </p>
      )}
    </section>
  );
}
