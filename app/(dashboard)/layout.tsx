import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth, signOut } from "@/auth";
import { AppShell } from "@/components/shell/AppShell";

function formatTopBarDate(date: Date): string {
  const iso = date.toISOString().slice(0, 10);
  const weekday = date
    .toLocaleDateString("en-US", { weekday: "short" })
    .toUpperCase();
  return `${iso} · ${weekday}`;
}

async function AuthenticatedShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const formattedDate = formatTopBarDate(new Date());

  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }

  return (
    <AppShell
      formattedDate={formattedDate}
      user={{
        name: session.user.name,
        email: session.user.email,
        image: session.user.image,
      }}
      signOutAction={handleSignOut}
    >
      {children}
    </AppShell>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#09090B] font-mono text-xs text-zinc-500">
          Loading DayStack...
        </div>
      }
    >
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}
