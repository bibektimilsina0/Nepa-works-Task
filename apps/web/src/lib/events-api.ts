import { api } from "./api-service";
import type {
  AnalyticsResult,
  CreateEventInput,
  EventEntity,
  EventsQuery,
  PaginatedEvents,
} from "./types";

export const eventsApi = {
  list: (query: EventsQuery = {}) =>
    api.get<PaginatedEvents>("/events", { ...query }),

  analytics: (hours = 24) =>
    api.get<AnalyticsResult>("/events/analytics", { hours }),

  create: (input: CreateEventInput) =>
    api.post<EventEntity>("/events", input),
};
