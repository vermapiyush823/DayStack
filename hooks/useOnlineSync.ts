"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useOfflineQueue } from "@/store/useOfflineQueue";

function subscribeOnlineStatus(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot(): boolean {
  return typeof navigator !== "undefined" ? navigator.onLine : true;
}

function getServerSnapshot(): boolean {
  return true;
}

export function useOnlineSync() {
  const queryClient = useQueryClient();
  const queue = useOfflineQueue((s) => s.queue);
  const dequeue = useOfflineQueue((s) => s.dequeue);

  const isOnline = useSyncExternalStore(
    subscribeOnlineStatus,
    getOnlineSnapshot,
    getServerSnapshot
  );

  const [isSyncing, setIsSyncing] = useState(false);
  const syncingRef = useRef(false);

  const flushQueue = useCallback(async () => {
    if (syncingRef.current) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) return;

    const pending = useOfflineQueue.getState().queue;
    if (pending.length === 0) return;

    syncingRef.current = true;
    setIsSyncing(true);

    let syncedCount = 0;

    try {
      for (const item of pending) {
        if (typeof navigator !== "undefined" && !navigator.onLine) {
          break;
        }

        try {
          const response = await fetch(item.url, {
            method: item.method,
            headers: { "Content-Type": "application/json" },
            body:
              item.body !== undefined ? JSON.stringify(item.body) : undefined,
          });

          if (response.ok) {
            dequeue(item.id);
            syncedCount += 1;
          } else if (response.status >= 400 && response.status < 500) {
            // Drop invalid/stale 4xx item so it does not block subsequent syncs
            dequeue(item.id);
          } else {
            // Stop on 5xx server failure so remaining queue retries later
            break;
          }
        } catch {
          // Network failure while flushing — stop and preserve remaining queue
          break;
        }
      }

      if (syncedCount > 0) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ["work-tasks"] }),
          queryClient.invalidateQueries({ queryKey: ["work-tasks-rollover"] }),
          queryClient.invalidateQueries({ queryKey: ["study-items"] }),
          queryClient.invalidateQueries({ queryKey: ["daily-log"] }),
          queryClient.invalidateQueries({ queryKey: ["meal-presets"] }),
          queryClient.invalidateQueries({ queryKey: ["user-preferences"] }),
          queryClient.invalidateQueries({ queryKey: ["weekly-review"] }),
        ]);

        toast.success(
          `Synced ${syncedCount} offline change${syncedCount === 1 ? "" : "s"}`
        );
      }
    } finally {
      syncingRef.current = false;
      setIsSyncing(false);
    }
  }, [dequeue, queryClient]);

  useEffect(() => {
    if (!isOnline || queue.length === 0) return;
    const timer = window.setTimeout(() => {
      void flushQueue();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [isOnline, queue.length, flushQueue]);

  return {
    isOnline,
    isSyncing,
    pendingCount: queue.length,
    flushQueue,
  };
}
