"use client";

import {
  Suspense,
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DeepWorkTimer } from "@/components/DeepWorkTimer";
import { InstallPrompt } from "@/components/InstallPrompt";
import { QuickAddModal } from "@/components/QuickAddModal";
import { useOnlineSync } from "@/hooks/useOnlineSync";
import {
  useUpdateUserPreferences,
  useUserPreferences,
} from "@/hooks/useUserPreferences";
import type { ContextMode } from "@/models/User";
import type { MobilePillarTab } from "./navigation";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { MobileBottomNav } from "./MobileBottomNav";

interface ShellContextValue {
  contextMode: ContextMode;
  mobileTab: MobilePillarTab;
  openQuickAdd: () => void;
}

const ShellContext = createContext<ShellContextValue>({
  contextMode: "normal",
  mobileTab: "today",
  openQuickAdd: () => {},
});

export function useDayStackShell() {
  return useContext(ShellContext);
}

const VALID_TABS: ReadonlySet<string> = new Set([
  "today",
  "work",
  "study",
  "fitness",
]);

function ShortcutParamsReader({
  onResult,
}: {
  onResult: (params: { quickAdd: boolean; tab: MobilePillarTab | null }) => void;
}) {
  const searchParams = useSearchParams();
  const quickAdd = searchParams.get("quickAdd") === "true";
  const rawTab = searchParams.get("tab");
  const tab =
    rawTab && VALID_TABS.has(rawTab) ? (rawTab as MobilePillarTab) : null;

  useEffect(() => {
    onResult({ quickAdd, tab });
  }, [quickAdd, tab, onResult]);

  return null;
}

interface AppShellProps {
  children: React.ReactNode;
  formattedDate: string;
  initialContextMode?: ContextMode;
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  signOutAction: () => Promise<void>;
}

export function AppShell({
  children,
  formattedDate,
  initialContextMode = "normal",
  user,
  signOutAction,
}: AppShellProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [userMobileTab, setUserMobileTab] = useState<MobilePillarTab | null>(
    null
  );
  const [shortcutState, setShortcutState] = useState<{
    quickAdd: boolean;
    tab: MobilePillarTab | null;
  }>({ quickAdd: false, tab: null });
  const [dismissedShortcutQuickAdd, setDismissedShortcutQuickAdd] =
    useState(false);

  const { isOnline, isSyncing, pendingCount } = useOnlineSync();
  const { data: preferences } = useUserPreferences();
  const updatePreferences = useUpdateUserPreferences();
  const contextMode = preferences?.contextMode ?? initialContextMode;

  const effectiveQuickAddOpen =
    quickAddOpen || (shortcutState.quickAdd && !dismissedShortcutQuickAdd);
  const effectiveMobileTab: MobilePillarTab =
    userMobileTab ?? shortcutState.tab ?? "today";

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

  const handleQuickAddOpenChange = (open: boolean) => {
    setQuickAddOpen(open);
    if (!open && shortcutState.quickAdd) {
      setDismissedShortcutQuickAdd(true);
      const nextParams = new URLSearchParams(window.location.search);
      nextParams.delete("quickAdd");
      const qs = nextParams.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }
  };

  const handleSelectMobileTab = (tab: MobilePillarTab) => {
    setUserMobileTab(tab);
  };

  const handleChangeContextMode = (mode: ContextMode) => {
    updatePreferences.mutate({ contextMode: mode });
  };

  return (
    <ShellContext.Provider
      value={{
        contextMode,
        mobileTab: effectiveMobileTab,
        openQuickAdd: () => setQuickAddOpen(true),
      }}
    >
      <Suspense fallback={null}>
        <ShortcutParamsReader onResult={setShortcutState} />
      </Suspense>

      <div className="flex min-h-screen w-full bg-[#09090B] text-zinc-100">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
          user={user}
          signOutAction={signOutAction}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar
            formattedDate={formattedDate}
            contextMode={contextMode}
            onChangeContextMode={handleChangeContextMode}
            onOpenQuickAdd={() => setQuickAddOpen(true)}
            isOnline={isOnline}
            isSyncing={isSyncing}
            pendingCount={pendingCount}
          />

          <main className="flex-1 px-4 py-5 pb-28 lg:px-6 lg:py-6 lg:pb-8">
            <div className="mx-auto w-full max-w-7xl space-y-4">
              <div className="lg:hidden">
                <InstallPrompt variant="banner" />
              </div>
              {children}
            </div>
          </main>
        </div>

        <DeepWorkTimer variant="mobile" />

        <MobileBottomNav
          activeTab={effectiveMobileTab}
          onSelectTab={handleSelectMobileTab}
          onOpenQuickAdd={() => setQuickAddOpen(true)}
        />

        <QuickAddModal
          open={effectiveQuickAddOpen}
          onOpenChange={handleQuickAddOpenChange}
        />
      </div>
    </ShellContext.Provider>
  );
}
