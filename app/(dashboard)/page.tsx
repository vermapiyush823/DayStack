import { Suspense } from "react";
import { format } from "date-fns";
import { connection } from "next/server";
import { BentoDashboard } from "@/components/dashboard/BentoDashboard";

async function TodayDashboardContent() {
  await connection();
  const todayIso = format(new Date(), "yyyy-MM-dd");
  return <BentoDashboard todayIso={todayIso} />;
}

export default function DashboardHomePage() {
  return (
    <Suspense
      fallback={
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {[0, 1, 2].map((col) => (
            <div
              key={col}
              className="h-64 animate-pulse rounded-xl border border-[#27272A] bg-[#18181B]"
            />
          ))}
        </div>
      }
    >
      <TodayDashboardContent />
    </Suspense>
  );
}
