import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { eventsApi } from "@/lib/events-api";
import type { CreateEventInput, EventsQuery } from "@/lib/types";

const POLL_INTERVAL_MS = 5_000;

export const eventsQueryKeys = {
  all: ["events"] as const,
  lists: () => [...eventsQueryKeys.all, "list"] as const,
  list: (query: EventsQuery) => [...eventsQueryKeys.lists(), query] as const,
  analytics: (hours = 24) =>
    [...eventsQueryKeys.all, "analytics", hours] as const,
};

export function useEvents(query: EventsQuery) {
  return useQuery({
    queryKey: eventsQueryKeys.list(query),
    queryFn: () => eventsApi.list(query),
    placeholderData: (previous) => previous,
  });
}

/** Polls GET /api/events/analytics every 5s. */
export function useAnalytics(hours = 24) {
  return useQuery({
    queryKey: eventsQueryKeys.analytics(hours),
    queryFn: () => eventsApi.analytics(hours),
    refetchInterval: POLL_INTERVAL_MS,
    placeholderData: (previous) => previous,
  });
}

export function useCreateEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateEventInput) => eventsApi.create(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: eventsQueryKeys.lists() });
      queryClient.invalidateQueries({ queryKey: eventsQueryKeys.analytics() });
    },
  });
}
