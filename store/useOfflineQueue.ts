"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type OfflineHttpMethod = "POST" | "PATCH" | "PUT" | "DELETE";

export interface OfflineQueueItem {
  id: string;
  url: string;
  method: OfflineHttpMethod;
  body?: unknown;
  timestamp: number;
}

interface OfflineQueueState {
  queue: OfflineQueueItem[];
  enqueue: (item: Omit<OfflineQueueItem, "id" | "timestamp">) => void;
  dequeue: (id: string) => void;
  clearQueue: () => void;
}

export const useOfflineQueue = create<OfflineQueueState>()(
  persist(
    (set) => ({
      queue: [],

      enqueue: (item) =>
        set((state) => ({
          queue: [
            ...state.queue,
            {
              ...item,
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
              timestamp: Date.now(),
            },
          ],
        })),

      dequeue: (id) =>
        set((state) => ({
          queue: state.queue.filter((entry) => entry.id !== id),
        })),

      clearQueue: () => set({ queue: [] }),
    }),
    {
      name: "daystack-offline-queue",
    }
  )
);
