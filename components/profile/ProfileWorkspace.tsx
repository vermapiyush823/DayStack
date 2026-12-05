"use client";

import { useState } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  BookOpen,
  Briefcase,
  ChevronRight,
  Dumbbell,
  FolderKanban,
  LogOut,
  Settings,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import { signOutAction } from "@/app/actions/auth";
import {
  useDeleteAccount,
  useUpdateUserProfile,
  useUserProfile,
} from "@/hooks/useUserProfile";
import { useOfflineQueue } from "@/store/useOfflineQueue";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function getInitials(name: string, email: string): string {
  const source = name.trim() || email.trim();
  if (!source) return "DS";
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function ProfileWorkspace() {
  const queryClient = useQueryClient();
  const clearQueue = useOfflineQueue((s) => s.clearQueue);

  const { data, isLoading } = useUserProfile();
  const updateProfile = useUpdateUserProfile();
  const deleteAccount = useDeleteAccount();

  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [deleteSheetOpen, setDeleteSheetOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const profile = data?.profile;
  const stats = data?.stats;

  const displayedName = nameDraft !== null ? nameDraft : (profile?.name ?? "");

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = displayedName.trim();
    if (!trimmed || trimmed === profile?.name) {
      setNameDraft(null);
      return;
    }
    updateProfile.mutate(
      { name: trimmed },
      {
        onSuccess: () => setNameDraft(null),
      }
    );
  };

  const handleSignOut = async () => {
    clearQueue();
    queryClient.clear();
    await signOutAction();
  };

  const handleConfirmDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (confirmText.trim().toUpperCase() !== "DELETE") return;

    setIsDeleting(true);
    try {
      await deleteAccount.mutateAsync();
      clearQueue();
      queryClient.clear();
      toast.success("Account deleted");
      await signOutAction();
    } catch {
      setIsDeleting(false);
    }
  };

  if (isLoading || !profile) {
    return (
      <div className="space-y-4">
        <div className="h-28 animate-pulse rounded-2xl border border-[#27272A] bg-[#18181B]" />
        <div className="h-32 animate-pulse rounded-2xl border border-[#27272A] bg-[#18181B]" />
        <div className="h-24 animate-pulse rounded-2xl border border-[#27272A] bg-[#18181B]" />
      </div>
    );
  }

  const memberSince = profile.createdAt
    ? format(parseISO(profile.createdAt), "MMM d, yyyy")
    : null;

  return (
    <div className="space-y-4">
      {/* Avatar & Identity Card */}
      <section className="flex items-center gap-4 rounded-2xl border border-[#27272A] bg-[#18181B] p-4">
        {profile.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={profile.image}
            alt={profile.name}
            className="h-16 w-16 shrink-0 rounded-full border border-[#27272A] object-cover"
          />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-indigo-500/30 bg-indigo-500/15 font-mono text-lg font-bold text-indigo-300">
            {getInitials(profile.name, profile.email)}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-bold tracking-tight text-zinc-50">
            {profile.name}
          </h2>
          <p className="truncate font-mono text-xs text-zinc-400">
            {profile.email}
          </p>
          {memberSince && (
            <p className="mt-1 font-mono text-[11px] text-zinc-500">
              Member since {memberSince}
            </p>
          )}
        </div>
      </section>

      {/* Edit Display Name */}
      <section className="space-y-3 rounded-2xl border border-[#27272A] bg-[#18181B] p-4">
        <div className="flex items-center gap-2">
          <UserIcon className="h-4 w-4 text-indigo-400" />
          <h3 className="text-sm font-semibold text-zinc-100">Display Name</h3>
        </div>

        <form onSubmit={handleSaveName} className="flex gap-2">
          <Input
            value={displayedName}
            onChange={(e) => setNameDraft(e.target.value)}
            placeholder="Your name"
            maxLength={80}
            className="h-12 flex-1 rounded-xl border-[#27272A] bg-[#09090B] text-sm text-zinc-100 select-text"
          />
          <Button
            type="submit"
            disabled={
              updateProfile.isPending ||
              !displayedName.trim() ||
              displayedName.trim() === profile.name
            }
            className="min-h-[48px] rounded-xl bg-zinc-50 px-4 text-xs font-semibold text-zinc-950 hover:bg-zinc-200 active:scale-[0.97]"
          >
            {updateProfile.isPending ? "Saving..." : "Save"}
          </Button>
        </form>
      </section>

      {/* Account Data Summary */}
      {stats && (
        <section className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl border border-[#27272A] bg-[#18181B] p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-zinc-400">
              <Briefcase className="h-3.5 w-3.5 text-indigo-400" />
              <span>Work Tasks</span>
            </div>
            <p className="mt-1 font-mono text-xl font-bold text-zinc-100">
              {stats.workTasksCount}
            </p>
          </div>

          <div className="rounded-2xl border border-[#27272A] bg-[#18181B] p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-zinc-400">
              <BookOpen className="h-3.5 w-3.5 text-emerald-400" />
              <span>Prep Items</span>
            </div>
            <p className="mt-1 font-mono text-xl font-bold text-zinc-100">
              {stats.studyItemsCount}
            </p>
          </div>

          <div className="rounded-2xl border border-[#27272A] bg-[#18181B] p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-zinc-400">
              <FolderKanban className="h-3.5 w-3.5 text-emerald-400" />
              <span>Prep Tracks</span>
            </div>
            <p className="mt-1 font-mono text-xl font-bold text-zinc-100">
              {stats.studyTracksCount}
            </p>
          </div>

          <div className="rounded-2xl border border-[#27272A] bg-[#18181B] p-3.5">
            <div className="flex items-center gap-1.5 text-xs text-zinc-400">
              <Dumbbell className="h-3.5 w-3.5 text-amber-400" />
              <span>Days Logged</span>
            </div>
            <p className="mt-1 font-mono text-xl font-bold text-zinc-100">
              {stats.dailyLogsCount}
            </p>
          </div>
        </section>
      )}

      {/* Navigation & Session Actions */}
      <section className="space-y-2.5">
        <Link
          href="/settings"
          className="flex min-h-[54px] w-full items-center justify-between rounded-2xl border border-[#27272A] bg-[#18181B] px-4 transition-transform duration-100 active:scale-[0.98]"
        >
          <span className="flex items-center gap-2.5 text-sm font-medium text-zinc-100">
            <Settings className="h-4 w-4 text-zinc-400" />
            App Preferences &amp; Splits
          </span>
          <ChevronRight className="h-4 w-4 text-zinc-500" />
        </Link>

        <Button
          type="button"
          variant="outline"
          onClick={handleSignOut}
          className="min-h-[52px] w-full justify-start gap-2.5 rounded-2xl border-[#27272A] bg-[#18181B] px-4 text-sm font-medium text-zinc-200 hover:bg-zinc-900 active:scale-[0.98]"
        >
          <LogOut className="h-4 w-4 text-zinc-400" />
          Sign Out
        </Button>
      </section>

      {/* Danger Zone */}
      <section className="space-y-3 rounded-2xl border border-red-500/30 bg-red-500/5 p-4">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          <div>
            <h3 className="text-sm font-semibold text-red-300">Danger Zone</h3>
            <p className="mt-0.5 text-xs text-zinc-400">
              Permanently delete your account and all Work tasks, Prep tracks,
              notes, and Gym logs.
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setConfirmText("");
            setDeleteSheetOpen(true);
          }}
          className="min-h-[48px] w-full gap-2 rounded-xl border-red-500/40 bg-red-500/15 text-sm font-semibold text-red-300 hover:bg-red-500/25 active:scale-[0.98]"
        >
          <Trash2 className="h-4 w-4" />
          Delete Account
        </Button>
      </section>

      {/* Delete Account Confirmation Bottom Sheet */}
      <BottomSheet
        open={deleteSheetOpen}
        onOpenChange={(open) => {
          if (!isDeleting) setDeleteSheetOpen(open);
        }}
        title="Delete Account?"
        description="This action cannot be undone"
      >
        <form onSubmit={handleConfirmDeleteAccount} className="space-y-4">
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3.5 text-xs leading-relaxed text-red-200">
            All of your DayStack data ({stats?.workTasksCount ?? 0} work tasks,{" "}
            {stats?.studyItemsCount ?? 0} prep items,{" "}
            {stats?.studyTracksCount ?? 0} tracks, and{" "}
            {stats?.dailyLogsCount ?? 0} daily gym logs) will be permanently
            deleted.
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-400">
              Type <span className="font-mono font-bold text-red-300">DELETE</span> to confirm
            </label>
            <Input
              autoFocus
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
              autoCapitalize="characters"
              className="h-12 border-[#27272A] bg-[#09090B] font-mono text-sm text-zinc-100 select-text"
            />
          </div>

          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isDeleting}
              onClick={() => setDeleteSheetOpen(false)}
              className="min-h-[48px] flex-1 rounded-xl border-[#27272A] bg-[#09090B] text-sm font-medium text-zinc-300"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                isDeleting || confirmText.trim().toUpperCase() !== "DELETE"
              }
              className="min-h-[48px] flex-1 rounded-xl bg-red-600 text-sm font-semibold text-white hover:bg-red-500 disabled:opacity-40 active:scale-[0.98]"
            >
              {isDeleting ? "Deleting..." : "Delete Forever"}
            </Button>
          </div>
        </form>
      </BottomSheet>
    </div>
  );
}
