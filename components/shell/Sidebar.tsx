"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Layers,
  LogOut,
  Settings,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { InstallPrompt } from "@/components/InstallPrompt";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { DESKTOP_NAV_ITEMS, type NavItem } from "./navigation";

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  signOutAction: () => Promise<void>;
}

function NavIcon({ icon }: { icon: NavItem["icon"] }) {
  switch (icon) {
    case "today":
      return <CalendarDays className="h-4 w-4 shrink-0" />;
    case "study":
      return <BookOpen className="h-4 w-4 shrink-0" />;
    case "gym":
      return <Dumbbell className="h-4 w-4 shrink-0" />;
    case "review":
      return <TrendingUp className="h-4 w-4 shrink-0" />;
    case "settings":
      return <Settings className="h-4 w-4 shrink-0" />;
  }
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  user,
  signOutAction,
}: SidebarProps) {
  const pathname = usePathname();
  const initials = (user.name || user.email || "DS")
    .slice(0, 2)
    .toUpperCase();

  return (
    <aside
      className={cn(
        "hidden lg:flex flex-col shrink-0 border-r border-[#27272A] bg-[#09090B] transition-[width] duration-200 ease-out sticky top-0 h-screen",
        collapsed ? "w-16" : "w-56"
      )}
    >
      {/* Brand + collapse toggle */}
      <div
        className={cn(
          "flex h-14 items-center border-b border-[#27272A] px-3",
          collapsed ? "justify-center" : "justify-between"
        )}
      >
        <Link
          href="/"
          className={cn(
            "flex items-center gap-2.5 overflow-hidden",
            collapsed && "justify-center"
          )}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#27272A] bg-[#18181B]">
            <Layers className="h-4 w-4 text-zinc-100" />
          </span>
          {!collapsed && (
            <span className="font-semibold tracking-tight text-zinc-100">
              DayStack
            </span>
          )}
        </Link>

        {!collapsed && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            className="text-zinc-400 hover:bg-[#18181B] hover:text-zinc-100"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Expand trigger when collapsed */}
      {collapsed && (
        <div className="flex justify-center pt-3">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={onToggleCollapse}
                aria-label="Expand sidebar"
                className="text-zinc-400 hover:bg-[#18181B] hover:text-zinc-100"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">Expand sidebar</TooltipContent>
          </Tooltip>
        </div>
      )}

      {/* Navigation links */}
      <nav className="flex-1 space-y-1 px-2.5 py-4" aria-label="Primary">
        {DESKTOP_NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/" || pathname === "/dashboard"
              : pathname.startsWith(item.href);

          const linkEl = (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                collapsed && "justify-center px-0",
                isActive
                  ? "bg-[#18181B] text-zinc-50 border border-[#27272A]"
                  : "text-zinc-400 border border-transparent hover:bg-[#18181B]/60 hover:text-zinc-200"
              )}
            >
              <NavIcon icon={item.icon} />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );

          if (collapsed) {
            return (
              <Tooltip key={item.href}>
                <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
                <TooltipContent side="right">{item.label}</TooltipContent>
              </Tooltip>
            );
          }

          return linkEl;
        })}
      </nav>

      {/* Install App & User profile */}
      <div className="space-y-2 border-t border-[#27272A] p-2.5">
        <InstallPrompt variant="sidebar" collapsed={collapsed} />

        <div
          className={cn(
            "flex items-center gap-2.5 rounded-lg bg-[#18181B]/70 border border-[#27272A] p-2",
            collapsed && "flex-col gap-2 p-1.5"
          )}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-zinc-800 font-mono text-xs font-medium text-zinc-200">
            {initials}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-zinc-100">
                {user.name || "DayStack User"}
              </p>
              <p className="truncate font-mono text-[11px] text-zinc-500">
                {user.email || ""}
              </p>
            </div>
          )}
          <form action={signOutAction}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="submit"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Sign out"
                  className="text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side={collapsed ? "right" : "top"}>
                Sign out
              </TooltipContent>
            </Tooltip>
          </form>
        </div>
      </div>
    </aside>
  );
}
