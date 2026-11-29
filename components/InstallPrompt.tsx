"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, Share, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const IOS_DISMISS_KEY = "daystack-ios-install-dismissed";
const emptySubscribe = () => () => {};

function getClientEnvironment() {
  if (typeof window === "undefined") {
    return { isStandalone: true, isIosSafari: false, iosDismissed: true };
  }
  const nav = window.navigator as Navigator & { standalone?: boolean };
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true;
  const ua = window.navigator.userAgent.toLowerCase();
  const isIos = /iphone|ipad|ipod/.test(ua);
  const isSafari = /safari/.test(ua) && !/crios|fxios|edgios/.test(ua);
  const iosDismissed = window.localStorage.getItem(IOS_DISMISS_KEY) === "true";

  return {
    isStandalone,
    isIosSafari: isIos && isSafari,
    iosDismissed,
  };
}

interface InstallPromptProps {
  variant?: "sidebar" | "compact" | "banner";
  collapsed?: boolean;
}

export function InstallPrompt({
  variant = "sidebar",
  collapsed = false,
}: InstallPromptProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [iosDismissedState, setIosDismissedState] = useState<boolean | null>(
    null
  );

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  if (!mounted) return null;

  const env = getClientEnvironment();
  if (env.isStandalone || installed) {
    return null;
  }

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setInstalled(true);
    }
    setDeferredPrompt(null);
  };

  const handleDismissIos = () => {
    window.localStorage.setItem(IOS_DISMISS_KEY, "true");
    setIosDismissedState(true);
  };

  // Chromium / Android / Desktop beforeinstallprompt UI
  if (deferredPrompt) {
    if (variant === "compact") {
      return (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleInstallClick}
          className="h-8 gap-1.5 border-indigo-500/40 bg-indigo-500/10 px-2.5 text-xs text-indigo-200 hover:bg-indigo-500/20 lg:hidden"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden xs:inline">Install</span>
        </Button>
      );
    }

    if (variant === "sidebar" && collapsed) {
      return (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={handleInstallClick}
              aria-label="Install DayStack App"
              className="w-full border-indigo-500/40 bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20"
            >
              <Download className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">Install App</TooltipContent>
        </Tooltip>
      );
    }

    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleInstallClick}
        className={cn(
          "min-h-[44px] lg:min-h-0 gap-2 border-indigo-500/40 bg-indigo-500/10 text-xs font-medium text-indigo-200 hover:bg-indigo-500/20",
          variant === "sidebar" && "w-full justify-start"
        )}
      >
        <Download className="h-3.5 w-3.5 text-indigo-300" />
        <span>Install App</span>
      </Button>
    );
  }

  // iOS Safari fallback helper banner
  const isDismissed = iosDismissedState ?? env.iosDismissed;
  if (env.isIosSafari && !isDismissed && variant !== "compact") {
    return (
      <div className="flex items-center justify-between gap-2 rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-xs text-zinc-300">
        <span className="flex items-center gap-1.5 leading-snug">
          <Share className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
          <span>
            Install DayStack: tap <strong>Share</strong> →{" "}
            <strong>Add to Home Screen</strong>
          </span>
        </span>
        <button
          type="button"
          onClick={handleDismissIos}
          aria-label="Dismiss install hint"
          className="flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded text-zinc-500 hover:text-zinc-200"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return null;
}
