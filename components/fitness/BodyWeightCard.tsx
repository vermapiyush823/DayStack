"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { Scale } from "lucide-react";
import {
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { UpdateDailyLogPayload, WeightPoint } from "@/hooks/useDailyLog";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface BodyWeightCardProps {
  bodyWeightKg: number | null;
  targetWeightKg: number | null;
  weightHistory: WeightPoint[];
  onUpdateLog: (payload: UpdateDailyLogPayload) => void;
}

const emptySubscribe = () => () => {};

export function BodyWeightCard({
  bodyWeightKg,
  targetWeightKg,
  weightHistory,
  onUpdateLog,
}: BodyWeightCardProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [weightDraft, setWeightDraft] = useState("");
  const [weightFocused, setWeightFocused] = useState(false);

  const displayedWeight = weightFocused
    ? weightDraft
    : bodyWeightKg !== null && bodyWeightKg !== undefined
      ? String(bodyWeightKg)
      : "";

  const handleSaveWeight = (raw: string) => {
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

  // Compute raw points + rolling 7-entry/7-day average when 3+ entries exist
  const chartData = useMemo(() => {
    const showRolling = weightHistory.length >= 3;
    return weightHistory.map((pt, idx) => {
      let rollingAvg: number | null = null;
      if (showRolling) {
        const currentMs = new Date(`${pt.date}T00:00:00`).getTime();
        const windowPts = weightHistory.slice(0, idx + 1).filter((p) => {
          const ms = new Date(`${p.date}T00:00:00`).getTime();
          return currentMs - ms <= 6 * 24 * 60 * 60 * 1000;
        });
        const sum = windowPts.reduce((acc, p) => acc + p.bodyWeightKg, 0);
        rollingAvg = Number((sum / windowPts.length).toFixed(1));
      }
      return {
        date: pt.date,
        bodyWeightKg: pt.bodyWeightKg,
        rollingAvg,
      };
    });
  }, [weightHistory]);

  return (
    <Card className="border border-[#27272A] bg-[#18181B] ring-0">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-zinc-100">
              <Scale className="h-4 w-4 text-[var(--pillar-fitness)]" />
              Body Weight (60d)
            </CardTitle>
            {targetWeightKg !== null && (
              <p className="mt-0.5 font-mono text-[10px] text-zinc-500">
                Target: {targetWeightKg} kg
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <Input
              type="number"
              step="0.1"
              min={20}
              max={400}
              value={displayedWeight}
              onFocus={() => {
                setWeightDraft(
                  bodyWeightKg !== null && bodyWeightKg !== undefined
                    ? String(bodyWeightKg)
                    : ""
                );
                setWeightFocused(true);
              }}
              onChange={(e) => setWeightDraft(e.target.value)}
              onBlur={() => {
                setWeightFocused(false);
                handleSaveWeight(weightDraft);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.currentTarget.blur();
                }
              }}
              placeholder="67.5"
              aria-label="Today's body weight in kg"
              className="h-9 lg:h-7 w-20 border-[#27272A] bg-[#09090B] text-right font-mono text-xs text-zinc-100"
            />
            <span className="font-mono text-xs text-zinc-500">kg</span>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {mounted && chartData.length > 0 ? (
          <div className="h-32 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={chartData}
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
                    borderRadius: "8px",
                    fontSize: "11px",
                    color: "#FAFAFA",
                  }}
                  formatter={(val, name) => [
                    `${val} kg`,
                    name === "rollingAvg" ? "7d Avg" : "Weight",
                  ]}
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
                  strokeOpacity={chartData.length >= 3 ? 0.45 : 0.9}
                  strokeWidth={1.5}
                  dot={{ r: 3, fill: "#F59E0B", strokeWidth: 0 }}
                  activeDot={{ r: 4, fill: "#FBBF24" }}
                />
                {chartData.length >= 3 && (
                  <Line
                    type="monotone"
                    dataKey="rollingAvg"
                    connectNulls
                    stroke="#FCD34D"
                    strokeWidth={2}
                    dot={false}
                  />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="rounded-lg border border-dashed border-[#27272A] bg-[#09090B]/50 py-5 text-center text-xs text-zinc-500">
            Log a weigh-in anytime to plot your low-pressure trendline.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
