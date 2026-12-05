"use client";

export type HapticStyle = "light" | "medium" | "success";

const PATTERNS: Record<HapticStyle, number | number[]> = {
  light: 10,
  medium: 18,
  success: [12, 35, 18],
};

/**
 * Triggers short tactile vibration via the Web Vibration API when supported
 * (works on Android Chrome / Android PWAs; iOS WebKit does not expose Vibration API).
 */
export function triggerHaptic(style: HapticStyle = "light"): void {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") {
    return;
  }
  try {
    navigator.vibrate(PATTERNS[style]);
  } catch {
    // Ignore browsers that block vibration without prior gesture
  }
}
