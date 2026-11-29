import { BookOpen } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function StudyQueuePage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-zinc-50">
          Study Queue
        </h1>
        <p className="text-sm text-zinc-400">
          Spaced repetition deck, resource links, and review history.
        </p>
      </div>
      <Card className="border border-[#27272A] bg-[#18181B] ring-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm font-medium text-zinc-100">
            <BookOpen className="h-4 w-4 text-[var(--pillar-study)]" />
            Study Deck Ready for Phase 2
          </CardTitle>
          <CardDescription className="text-xs text-zinc-400">
            Backed by the <span className="font-mono">StudyItem</span> model and
            Zod validation schemas.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-xs text-zinc-500">
          Interactive queue filtering, confidence grading, and next-review
          scheduling will be wired here in Phase 2.
        </CardContent>
      </Card>
    </div>
  );
}
