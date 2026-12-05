"use client";

import {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BookOpen,
  Briefcase,
  CalendarCheck2,
  ChevronLeft,
  Dumbbell,
  Layers,
  LogOut,
  Plus,
  RefreshCw,
  Settings,
  User as UserIcon,
  WifiOff,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { triggerHaptic } from "@/lib/haptics";
import { InstallPrompt } from "@/components/InstallPrompt";
import { QuickAddSheet } from "@/components/QuickAddSheet";
import { useOnlineSync } from "@/hooks/useOnlineSync";
import {
  APP_TABS,
  resolveTabFromPathname,
  type AppTabId,
} from "./navigation";

export interface HeaderOverride {
  title: string;
  onBack?: () => void;
  rightAction?: {
    label: string;
    icon: ReactNode;
    onClick: () => void;
  };
}

interface ScopedHeaderOverride extends HeaderOverride {
  pathname: string;
}

interface ShellContextValue {
  activeTab: AppTabId;
  activeTrackId: string | null;
  setActiveTrackId: (trackId: string | null) => void;
  openQuickAdd: () => void;
  setHeaderOverride: (override: HeaderOverride | null) => void;
}

const ShellContext = createContext<ShellContextValue>({
  activeTab: "today",
  activeTrackId: null,
  setActiveTrackId: () => { },
  openQuickAdd: () => { },
  setHeaderOverride: () => { },
});

export function useDayStackShell() {
  return useContext(ShellContext);
}

function TabIcon({
  id,
  className,
}: {
  id: AppTabId;
  className?: string;
}) {
  switch (id) {
    case "today":
      return <CalendarCheck2 className={className} />;
    case "prep":
      return <BookOpen className={className} />;
    case "gym":
      return <Dumbbell className={className} />;
    case "work":
      return <Briefcase className={className} />;
  }
}

function ShortcutParamsReader({
  onQuickAdd,
}: {
  onQuickAdd: () => void;
}) {
  const searchParams = useSearchParams();
  const quickAdd = searchParams.get("quickAdd") === "true";

  useEffect(() => {
    if (quickAdd) {
      onQuickAdd();
    }
  }, [quickAdd, onQuickAdd]);

  return null;
}

interface AppShellProps {
  children: ReactNode;
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  signOutAction: () => Promise<void>;
}

export function AppShell({ children, user, signOutAction }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [scopedTrack, setScopedTrack] = useState<{
    pathname: string;
    trackId: string | null;
  } | null>(null);
  const [scopedHeaderOverride, setScopedHeaderOverride] =
    useState<ScopedHeaderOverride | null>(null);

  const { isOnline, isSyncing, pendingCount, flushQueue } = useOnlineSync();
  const activeTab = useMemo(() => resolveTabFromPathname(pathname), [pathname]);

  const isSettingsPage = pathname.startsWith("/settings");
  const isProfilePage = pathname.startsWith("/profile");
  const isUtilityPage = isSettingsPage || isProfilePage;

  const activeTrackId =
    scopedTrack?.pathname === pathname ? scopedTrack.trackId : null;
  const headerOverride =
    scopedHeaderOverride?.pathname === pathname ? scopedHeaderOverride : null;

  const setActiveTrackId = useCallback(
    (trackId: string | null) => {
      setScopedTrack({ pathname, trackId });
    },
    [pathname]
  );

  const setHeaderOverride = useCallback(
    (override: HeaderOverride | null) => {
      setScopedHeaderOverride(
        override ? { ...override, pathname } : null
      );
    },
    [pathname]
  );

  const defaultTitle = useMemo(() => {
    if (isProfilePage) return "Profile";
    if (isSettingsPage) return "Settings";
    return APP_TABS.find((t) => t.id === activeTab)?.label ?? "Today";
  }, [activeTab, isProfilePage, isSettingsPage]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setQuickAddOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleShortcutQuickAdd = useCallback(() => {
    setQuickAddOpen(true);
    const url = new URL(window.location.href);
    if (url.searchParams.has("quickAdd")) {
      url.searchParams.delete("quickAdd");
      const qs = url.searchParams.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }
  }, [pathname, router]);

  const displayTitle = headerOverride?.title ?? defaultTitle;

  const fabAccentClass = useMemo(() => {
    switch (activeTab) {
      case "prep":
        return "bg-emerald-500 text-zinc-950 hover:bg-emerald-400 shadow-emerald-950/50";
      case "gym":
        return "bg-amber-500 text-zinc-950 hover:bg-amber-400 shadow-amber-950/50";
      case "work":
        return "bg-indigo-500 text-zinc-50 hover:bg-indigo-400 shadow-indigo-950/50";
      default:
        return "bg-zinc-50 text-zinc-950 hover:bg-zinc-200 shadow-black/60";
    }
  }, [activeTab]);

  return (
    <ShellContext.Provider
      value={{
        activeTab,
        activeTrackId,
        setActiveTrackId,
        openQuickAdd: () => setQuickAddOpen(true),
        setHeaderOverride,
      }}
    >
      <Suspense fallback={null}>
        <ShortcutParamsReader onQuickAdd={handleShortcutQuickAdd} />
      </Suspense>

        <div className="flex h-[100dvh] w-full overflow-hidden bg-[#09090B] text-zinc-100 select-none touch-manipulation [-webkit-tap-highlight-color:transparent]">
          {/* Slim Desktop Left Navigation Rail (220px) */}
          <aside className="hidden lg:flex lg:w-[220px] lg:shrink-0 lg:flex-col lg:border-r lg:border-zinc-800/60 lg:bg-zinc-950">
            <div className="flex h-16 items-center gap-2.5 px-5 border-b border-zinc-800/60">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#27272A] bg-[#18181B]">
                <Layers className="h-4 w-4 text-zinc-100" />
              </div>
              <span className="text-sm font-semibold tracking-tight text-zinc-50">
                DayStack
              </span>
            </div>

            <nav className="flex-1 space-y-1 p-3">
              {APP_TABS.map((tab) => {
                const isActive = !isUtilityPage && activeTab === tab.id;
                return (
                  <Link
                    key={tab.id}
                    href={tab.href}
                    className={cn(
                      "flex min-h-[48px] items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-all active:scale-[0.97] duration-100",
                      isActive
                        ? cn(tab.accentBg, tab.accentText, "border", tab.accentBorder)
                        : "text-zinc-400 hover:bg-[#18181B] hover:text-zinc-100"
                    )}
                  >
                    <TabIcon id={tab.id} className="h-4.5 w-4.5 shrink-0" />
                    <span>{tab.label}</span>
                  </Link>
                );
              })}

              <div className="pt-3 mt-3 space-y-1 border-t border-zinc-800/60">
                <Link
                  href="/settings"
                  className={cn(
                    "flex min-h-[48px] items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-all active:scale-[0.97] duration-100",
                    isSettingsPage
                      ? "border border-zinc-700 bg-zinc-800/70 text-zinc-50"
                      : "text-zinc-400 hover:bg-[#18181B] hover:text-zinc-100"
                  )}
                >
                  <Settings className="h-4.5 w-4.5 shrink-0" />
                  <span>Settings</span>
                </Link>
                <Link
                  href="/profile"
                  className={cn(
                    "flex min-h-[48px] items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-all active:scale-[0.97] duration-100",
                    isProfilePage
                      ? "border border-zinc-700 bg-zinc-800/70 text-zinc-50"
                      : "text-zinc-400 hover:bg-[#18181B] hover:text-zinc-100"
                  )}
                >
                  <UserIcon className="h-4.5 w-4.5 shrink-0" />
                  <span>Profile</span>
                </Link>
              </div>
            </nav>

            <div className="space-y-3 border-t border-zinc-800/60 p-3">
              <InstallPrompt variant="sidebar" />

              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#27272A] bg-[#18181B] px-3 py-2.5">
                <Link href="/profile" className="min-w-0 flex-1 hover:opacity-80">
                  <p className="truncate text-xs font-medium text-zinc-200">
                    {user.name || "DayStack"}
                  </p>
                  <p className="truncate font-mono text-[10px] text-zinc-500">
                    {user.email || ""}
                  </p>
                </Link>
                <form action={signOutAction}>
                  <button
                    type="submit"
                    aria-label="Sign out"
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-100 active:scale-[0.95]"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </div>
          </aside>

          {/* Centered Mobile-Proportioned App Column */}
          <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
            {/* Minimal Sticky Translucent Header */}
            <header className="sticky top-0 z-30 shrink-0 border-b border-zinc-800/60 bg-zinc-950/80 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
              <div className="mx-auto flex h-14 max-w-xl items-center justify-between gap-3 px-4">
                <div className="flex min-w-0 items-center gap-1.5">
                  {headerOverride?.onBack ? (
                    <button
                      type="button"
                      onClick={headerOverride.onBack}
                      aria-label="Back"
                      className="-ml-2 flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full text-zinc-300 transition-transform duration-100 active:scale-[0.95] hover:text-zinc-50"
                    >
                      <ChevronLeft className="h-6 w-6" />
                    </button>
                  ) : isUtilityPage ? (
                    <button
                      type="button"
                      onClick={() => router.back()}
                      aria-label="Back"
                      className="-ml-2 flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full text-zinc-300 transition-transform duration-100 active:scale-[0.95] hover:text-zinc-50"
                    >
                      <ChevronLeft className="h-6 w-6" />
                    </button>
                  ) : null}

                  <h1 className="truncate text-2xl font-bold tracking-tight text-zinc-50">
                    {displayTitle}
                  </h1>

                  {(!isOnline || pendingCount > 0 || isSyncing) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isOnline && pendingCount > 0) void flushQueue();
                      }}
                      className={cn(
                        "ml-2 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px]",
                        !isOnline
                          ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                          : "border-indigo-500/40 bg-indigo-500/15 text-indigo-300"
                      )}
                    >
                      {!isOnline ? (
                        <>
                          <WifiOff className="h-3 w-3" />
                          <span>
                            Offline{pendingCount > 0 ? ` (${pendingCount})` : ""}
                          </span>
                        </>
                      ) : (
                        <>
                          <RefreshCw
                            className={cn("h-3 w-3", isSyncing && "animate-spin")}
                          />
                          <span>Sync ({pendingCount})</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {/* Single Contextual Right-Side Icon Button */}
                {headerOverride?.rightAction ? (
                  <button
                    type="button"
                    onClick={headerOverride.rightAction.onClick}
                    aria-label={headerOverride.rightAction.label}
                    className="-mr-2 flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full text-zinc-400 transition-all duration-100 hover:bg-zinc-900 hover:text-zinc-100 active:scale-[0.95]"
                  >
                    {headerOverride.rightAction.icon}
                  </button>
                ) : isSettingsPage ? (
                  <Link
                    href="/profile"
                    aria-label="Profile"
                    className="-mr-2 flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full text-zinc-400 transition-all duration-100 hover:bg-zinc-900 hover:text-zinc-100 active:scale-[0.95]"
                  >
                    <UserIcon className="h-5 w-5" />
                  </Link>
                ) : isProfilePage ? (
                  <Link
                    href="/settings"
                    aria-label="Settings"
                    className="-mr-2 flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full text-zinc-400 transition-all duration-100 hover:bg-zinc-900 hover:text-zinc-100 active:scale-[0.95]"
                  >
                    <Settings className="h-5 w-5" />
                  </Link>
                ) : (
                  <Link
                    href="/settings"
                    aria-label="Settings"
                    className="-mr-2 flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full text-zinc-400 transition-all duration-100 hover:bg-zinc-900 hover:text-zinc-100 active:scale-[0.95]"
                  >
                    <Settings className="h-5 w-5" />
                  </Link>
                )}
              </div>
            </header>

            {/* Scrollable Inner Main Content */}
            <main className="flex-1 overflow-y-auto overscroll-y-contain">
              <div className="mx-auto w-full max-w-xl px-4 pt-4 pb-24 lg:pb-16 space-y-4">
                <div className="lg:hidden">
                  <InstallPrompt variant="banner" />
                </div>
                {children}
              </div>
            </main>

            {/* Floating Quick-Add (+) Button in Bottom-Right Thumb Zone */}
            {!isUtilityPage && (
              <div className="pointer-events-none fixed inset-x-0 bottom-[4.5rem] z-30 lg:bottom-6 lg:left-[220px]">
                <div className="mx-auto flex max-w-xl justify-end px-4">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic("light");
                      setQuickAddOpen(true);
                    }}
                    aria-label="Quick Add"
                    className={cn(
                      "pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full shadow-lg transition-transform duration-100 active:scale-[0.94]",
                      fabAccentClass
                    )}
                  >
                    <Plus className="h-6 w-6 stroke-[2.5]" />
                  </button>
                </div>
              </div>
            )}

            {/* Mobile 4-Tab Translucent Bottom Bar */}
            <nav
              aria-label="Primary navigation"
              className="fixed inset-x-0 bottom-0 z-30 m-0 pt-0.5 pb-2.5 border-t border-zinc-800/60 bg-zinc-950/90 backdrop-blur-xl lg:hidden"
            >
              <div className="mx-auto grid h-12 max-w-xl grid-cols-4 items-center px-2">
                {APP_TABS.map((tab) => {
                  const isActive = !isUtilityPage && activeTab === tab.id;
                  return (
                    <Link
                      key={tab.id}
                      href={tab.href}
                      onClick={() => triggerHaptic("light")}
                      className={cn(
                        "flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl transition-transform duration-100 active:scale-[0.95]",
                        isActive ? tab.accentText : "text-zinc-500"
                      )}
                    >
                      <TabIcon id={tab.id} className="h-5 w-5" />
                      <span className="text-[11px] font-medium leading-none">
                        {tab.label}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </nav>
          </div>
        </div>

        <QuickAddSheet
          open={quickAddOpen}
          onOpenChange={setQuickAddOpen}
          defaultTab={activeTab}
          defaultTrackId={activeTrackId}
        />
    </ShellContext.Provider>
  );
}
