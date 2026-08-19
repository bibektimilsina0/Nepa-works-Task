import { AlertCircle } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { AnalyticsResult } from "@/lib/types";

interface AnalyticsCardProps {
  analytics: AnalyticsResult | undefined;
  isLoading: boolean;
  isError: boolean;
}

export function AnalyticsCard({
  analytics,
  isLoading,
  isError,
}: AnalyticsCardProps) {
  const rows = analytics?.counts_by_type ?? [];
  const maxCount = Math.max(1, ...rows.map((r) => r.count));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Top Event Types</CardTitle>
        <CardDescription>
          {analytics
            ? `${analytics.total_events.toLocaleString()} events in the last ${analytics.window_hours}h`
            : "Last 24 hours"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading && !analytics ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-6 w-full rounded" />
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center text-muted-foreground">
            <AlertCircle className="size-6" />
            <p className="text-sm">Couldn't load analytics.</p>
          </div>
        ) : rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No events in this window yet.
          </p>
        ) : (
          <ul className="flex flex-col gap-3" role="table" aria-label="Top event types by count">
            {rows.map((row) => (
              <li
                key={row.event_type}
                role="row"
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1"
              >
                <span
                  role="cell"
                  className="truncate text-sm text-foreground"
                  title={row.event_type}
                >
                  {row.event_type}
                </span>
                <span
                  role="cell"
                  className="text-right text-sm tabular-nums text-muted-foreground"
                >
                  {row.count.toLocaleString()}
                </span>
                <div
                  role="presentation"
                  className="col-span-2 h-2 overflow-hidden rounded-full bg-muted"
                >
                  <div
                    className="h-full rounded-full bg-primary transition-[width]"
                    style={{ width: `${(row.count / maxCount) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
