"use client";

import { useRouter } from "next/navigation";
import { RefreshCw, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function OfflinePage() {
  const router = useRouter();

  const handleRetry = () => {
    router.push("/");
    router.refresh();
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#09090B] px-4 py-12 text-zinc-100">
      <Card className="w-full max-w-md border border-[#27272A] bg-[#18181B] text-zinc-100 ring-0">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/10">
            <WifiOff className="h-6 w-6 text-amber-400" />
          </div>
          <CardTitle className="text-lg font-semibold text-zinc-50">
            You&apos;re offline
          </CardTitle>
          <CardDescription className="text-sm text-zinc-400">
            You&apos;re offline — cached data is still available, and any queued
            changes will sync automatically once your connection returns.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center pt-2">
          <Button
            type="button"
            onClick={handleRetry}
            className="min-h-[44px] gap-2 bg-zinc-50 px-5 text-zinc-950 hover:bg-zinc-200"
          >
            <RefreshCw className="h-4 w-4" />
            Retry Connection
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
