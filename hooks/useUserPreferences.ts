"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { fetchJson } from "@/lib/fetch-json";
import { offlineFetch } from "@/lib/offline-fetch";
import type { UpdateUserPreferencesInput } from "@/lib/validations/user";
import type { IUserPreferences } from "@/models/User";

export const USER_PREFERENCES_QUERY_KEY = ["user-preferences"] as const;

interface PreferencesResponse {
  preferences: IUserPreferences;
}

export function useUserPreferences(initialData?: IUserPreferences) {
  return useQuery({
    queryKey: USER_PREFERENCES_QUERY_KEY,
    queryFn: async () => {
      const res = await fetchJson<PreferencesResponse>("/api/user/preferences");
      return res.preferences;
    },
    initialData,
  });
}

export function useUpdateUserPreferences() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdateUserPreferencesInput) => {
      const res = await offlineFetch<PreferencesResponse>(
        "/api/user/preferences",
        {
          method: "PATCH",
          body: payload,
        }
      );
      return res.preferences;
    },
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: USER_PREFERENCES_QUERY_KEY });
      const previous = queryClient.getQueryData<IUserPreferences>(
        USER_PREFERENCES_QUERY_KEY
      );

      if (previous) {
        queryClient.setQueryData<IUserPreferences>(USER_PREFERENCES_QUERY_KEY, {
          ...previous,
          ...payload,
        });
      }

      return { previous };
    },
    onError: (error, _payload, context) => {
      if (context?.previous) {
        queryClient.setQueryData(USER_PREFERENCES_QUERY_KEY, context.previous);
      }
      toast.error(error.message || "Failed to update preferences");
    },
    onSettled: () => {
      if (typeof navigator === "undefined" || navigator.onLine) {
        queryClient.invalidateQueries({ queryKey: USER_PREFERENCES_QUERY_KEY });
        queryClient.invalidateQueries({ queryKey: ["daily-log"] });
      }
    },
  });
}
