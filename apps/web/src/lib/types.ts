export interface EventEntity {
  id: string;
  user_id: string;
  event_type: string;
  payload: Record<string, unknown>;
  timestamp: string;
  created_at: string;
}

export interface PaginatedEvents {
  data: EventEntity[];
  meta: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}

export interface EventsQuery {
  page?: number;
  limit?: number;
  event_type?: string;
  search?: string;
  start_date?: string;
  end_date?: string;
}

export interface AnalyticsResult {
  window_hours: number;
  total_events: number;
  counts_by_type: Array<{ event_type: string; count: number }>;
}

export interface CreateEventInput {
  id: string;
  user_id: string;
  event_type: string;
  payload: Record<string, unknown>;
  timestamp: string;
}
