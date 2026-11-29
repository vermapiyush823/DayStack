import { Dumbbell } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function GymLogPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-50">
          Gym Log
        </h1>
        <p className="text-sm text-zinc-400">
          Training splits, exercises, sets, and meal presets.
        </p>
      </div>
      <Card className="border border-[#27272A] bg-[#18181B] ring-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm font-medium text-zinc-100">
            <Dumbbell className="h-4 w-4 text-[var(--pillar-fitness)]" />
            Fitness &amp; Nutrition Ready for Phase 2
          </CardTitle>
          <CardDescription className="text-xs text-zinc-400">
            Backed by <span className="font-mono">DailyLog</span> and{" "}
            <span className="font-mono">MealPreset</span> models.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-xs text-zinc-500">
          Set/rep logging, 1-click meal presets, and body-weight trend tracking
          will be wired here in Phase 2.
        </CardContent>
      </Card>
    </div>
  );
}
