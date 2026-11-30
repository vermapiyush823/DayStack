"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type TimerMode = "focus" | "break";
export type TimerTargetType = "work" | "study";

interface TimerState {
  activeTaskId: string | null;
  activeTaskTitle: string | null;
  activeTargetType: TimerTargetType;
  durationMinutes: number;
  remainingSeconds: number;
  isRunning: boolean;
  mode: TimerMode;
  afterHoursDate: string | null;

  startFocusSession: (
    taskId: string | null,
    taskTitle: string | null,
    durationMinutes?: number,
    targetType?: TimerTargetType
  ) => void;
  toggleRunning: () => void;
  pauseTimer: () => void;
  resetTimer: (durationMinutes?: number) => void;
  tick: () => void;
  switchMode: (mode: TimerMode, durationMinutes?: number) => void;
  clearSession: (defaultFocusMinutes?: number) => void;
  setAfterHoursDate: (date: string | null) => void;
}

const DEFAULT_FOCUS_MINUTES = 50;
const DEFAULT_BREAK_MINUTES = 10;

export const useTimerStore = create<TimerState>()(
  persist(
    (set, get) => ({
      activeTaskId: null,
      activeTaskTitle: null,
      activeTargetType: "work",
      durationMinutes: DEFAULT_FOCUS_MINUTES,
      remainingSeconds: DEFAULT_FOCUS_MINUTES * 60,
      isRunning: false,
      mode: "focus",
      afterHoursDate: null,

      startFocusSession: (taskId, taskTitle, durationMinutes, targetType = "work") => {
        const mins = Math.max(
          1,
          durationMinutes ?? get().durationMinutes ?? DEFAULT_FOCUS_MINUTES
        );
        set({
          activeTaskId: taskId,
          activeTaskTitle: taskTitle,
          activeTargetType: targetType,
          durationMinutes: mins,
          remainingSeconds: mins * 60,
          isRunning: true,
          mode: "focus",
        });
      },

      toggleRunning: () => {
        set((state) => ({ isRunning: !state.isRunning }));
      },

      pauseTimer: () => {
        set({ isRunning: false });
      },

      resetTimer: (durationMinutes) => {
        const currentMode = get().mode;
        const mins =
          durationMinutes ??
          (currentMode === "break"
            ? DEFAULT_BREAK_MINUTES
            : get().durationMinutes || DEFAULT_FOCUS_MINUTES);
        set({
          remainingSeconds: mins * 60,
          isRunning: false,
        });
      },

      tick: () => {
        set((state) => {
          if (!state.isRunning || state.remainingSeconds <= 0) {
            return state;
          }
          return { remainingSeconds: state.remainingSeconds - 1 };
        });
      },

      switchMode: (mode, durationMinutes) => {
        const mins =
          durationMinutes ??
          (mode === "break" ? DEFAULT_BREAK_MINUTES : DEFAULT_FOCUS_MINUTES);
        set({
          mode,
          durationMinutes: mins,
          remainingSeconds: mins * 60,
          isRunning: false,
        });
      },

      clearSession: (defaultFocusMinutes = DEFAULT_FOCUS_MINUTES) => {
        set({
          activeTaskId: null,
          activeTaskTitle: null,
          activeTargetType: "work",
          durationMinutes: defaultFocusMinutes,
          remainingSeconds: defaultFocusMinutes * 60,
          isRunning: false,
          mode: "focus",
        });
      },

      setAfterHoursDate: (date) => {
        set({ afterHoursDate: date });
      },
    }),
    {
      name: "daystack-timer-storage",
      partialize: (state) => ({
        activeTaskId: state.activeTaskId,
        activeTaskTitle: state.activeTaskTitle,
        activeTargetType: state.activeTargetType,
        durationMinutes: state.durationMinutes,
        remainingSeconds: state.remainingSeconds,
        isRunning: state.isRunning,
        mode: state.mode,
        afterHoursDate: state.afterHoursDate,
      }),
    }
  )
);
