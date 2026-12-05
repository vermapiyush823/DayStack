"use client";

import type { ReactNode } from "react";
import { Drawer } from "vaul";
import { cn } from "@/lib/utils";

interface BottomSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  fullHeight?: boolean;
  className?: string;
}

export function BottomSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  fullHeight = false,
  className,
}: BottomSheetProps) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} repositionInputs={false}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px]" />
        <Drawer.Content
          className={cn(
            "fixed inset-x-0 bottom-0 z-50 mx-auto flex max-w-xl flex-col rounded-t-2xl border-t border-x border-[#27272A] bg-[#18181B] text-zinc-100 shadow-2xl outline-none select-none touch-manipulation [-webkit-tap-highlight-color:transparent]",
            fullHeight ? "h-[90dvh]" : "max-h-[88dvh]",
            className
          )}
        >
          <div className="mx-auto mt-3 mb-2 h-1 w-10 shrink-0 rounded-full bg-zinc-700" />
          <div className="shrink-0 px-5 pb-3 border-b border-[#27272A]/80">
            <Drawer.Title className="text-base font-semibold tracking-tight text-zinc-50">
              {title}
            </Drawer.Title>
            {description ? (
              <Drawer.Description className="mt-0.5 text-xs text-zinc-400">
                {description}
              </Drawer.Description>
            ) : (
              <Drawer.Description className="sr-only">
                {title}
              </Drawer.Description>
            )}
          </div>
          <div className="flex-1 overflow-y-auto overscroll-y-contain px-5 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            {children}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
