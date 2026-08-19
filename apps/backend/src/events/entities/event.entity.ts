export interface EventEntity {
  id: string;
  user_id: string;
  event_type: string;
  payload: Record<string, unknown>;
  timestamp: string;
  created_at: string;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}

export interface AnalyticsResult {
  window_hours: number;
  total_events: number;
  counts_by_type: Array<{ event_type: string; count: number }>;
}
