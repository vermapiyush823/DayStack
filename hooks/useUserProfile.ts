"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { fetchJson } from "@/lib/fetch-json";

export interface UserProfileDTO {
  id: string;
  name: string;
  email: string;
  image: string | null;
  createdAt: string | null;
}

export interface UserProfileStats {
  workTasksCount: number;
  studyItemsCount: number;
  studyTracksCount: number;
  dailyLogsCount: number;
}

export interface UserProfileResponse {
  profile: UserProfileDTO;
  stats: UserProfileStats;
}

export const USER_PROFILE_QUERY_KEY = ["user-profile"] as const;

export function useUserProfile() {
  return useQuery({
    queryKey: USER_PROFILE_QUERY_KEY,
    queryFn: () => fetchJson<UserProfileResponse>("/api/user/profile"),
  });
}

export function useUpdateUserProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { name: string }) =>
      fetchJson<{ profile: UserProfileDTO }>("/api/user/profile", {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    onSuccess: (res) => {
      queryClient.setQueryData<UserProfileResponse>(
        USER_PROFILE_QUERY_KEY,
        (prev) => (prev ? { ...prev, profile: res.profile } : prev)
      );
      toast.success("Profile updated");
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Could not update profile"
      );
    },
  });
}

export function useDeleteAccount() {
  return useMutation({
    mutationFn: () =>
      fetchJson<{ deleted: boolean }>("/api/user/profile", {
        method: "DELETE",
        body: JSON.stringify({ confirm: "DELETE" }),
      }),
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Could not delete account"
      );
    },
  });
}
