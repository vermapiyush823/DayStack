"use client";

import {
  useOfflineQueue,
  type OfflineHttpMethod,
} from "@/store/useOfflineQueue";

interface OfflineFetchOptions {
  method: OfflineHttpMethod;
  body?: unknown;
  headers?: HeadersInit;
}

function isNetworkFailure(error: unknown): boolean {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return true;
  }
  if (error instanceof TypeError) {
    return true;
  }
  return false;
}

/**
 * Offline-aware mutation fetch wrapper.
 * When offline or when fetch encounters a network TypeError, enqueues the mutation
 * into `useOfflineQueue` and resolves optimistically so UI updates do not roll back.
 */
export async function offlineFetch<T = Record<string, unknown>>(
  url: string,
  options: OfflineFetchOptions
): Promise<T> {
  const { method, body, headers } = options;

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    useOfflineQueue.getState().enqueue({ url, method, body });
    return { offlineQueued: true } as unknown as T;
  }

  try {
    const response = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(headers ?? {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const data = (await response.json().catch(() => ({}))) as {
      error?: string;
    } & T;

    if (!response.ok) {
      throw new Error(data.error || `Request failed (${response.status})`);
    }

    return data;
  } catch (error) {
    if (isNetworkFailure(error)) {
      useOfflineQueue.getState().enqueue({ url, method, body });
      return { offlineQueued: true } as unknown as T;
    }
    throw error;
  }
}
