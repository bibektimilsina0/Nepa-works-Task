import { AlertCircle, Inbox } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import type { EventEntity } from "@/lib/types";

interface ActivityFeedProps {
  events: EventEntity[] | undefined;
  isLoading: boolean;
  isError: boolean;
  total: number | undefined;
}

const relativeFormatter = new Intl.RelativeTimeFormat("en", {
  numeric: "auto",
});

function relativeTime(iso: string): string {
  const diffMs = new Date(iso).getTime() - Date.now();
  const diffSec = Math.round(diffMs / 1000);
  if (Math.abs(diffSec) < 60) return relativeFormatter.format(diffSec, "second");
  const diffMin = Math.round(diffSec / 60);
  if (Math.abs(diffMin) < 60) return relativeFormatter.format(diffMin, "minute");
  const diffHour = Math.round(diffMin / 60);
  if (Math.abs(diffHour) < 24) return relativeFormatter.format(diffHour, "hour");
  const diffDay = Math.round(diffHour / 24);
  return relativeFormatter.format(diffDay, "day");
}

export function ActivityFeed({
  events,
  isLoading,
  isError,
  total,
}: ActivityFeedProps) {
  return (
    <Card className="flex h-full flex-col">
      <CardHeader>
        <CardTitle>Activity Feed</CardTitle>
        <CardDescription>
          {total !== undefined
            ? `${total.toLocaleString()} matching event${total === 1 ? "" : "s"}`
            : "Live user activity"}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-1 px-0">
        <ScrollArea className="h-[28rem] px-(--card-spacing)">
          {isLoading && !events ? (
            <div className="flex flex-col gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full rounded-lg" />
              ))}
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground">
              <AlertCircle className="size-8" />
              <p className="text-sm">Couldn't load events.</p>
            </div>
          ) : !events || events.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground">
              <Inbox className="size-8" />
              <p className="text-sm">No events match your filters.</p>
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {events.map((event) => (
                <li
                  key={event.id}
                  className="flex flex-col gap-1.5 rounded-lg border border-border/60 bg-muted/30 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{event.event_type}</Badge>
                      <span className="text-xs text-muted-foreground">
                        {event.user_id}
                      </span>
                    </div>
                    <time
                      dateTime={event.timestamp}
                      title={new Date(event.timestamp).toLocaleString()}
                      className="shrink-0 text-xs text-muted-foreground"
                    >
                      {relativeTime(event.timestamp)}
                    </time>
                  </div>
                  {Object.keys(event.payload).length > 0 && (
                    <pre className="overflow-x-auto rounded bg-background/60 p-2 text-xs text-muted-foreground">
                      {JSON.stringify(event.payload)}
                    </pre>
                  )}
                </li>
              ))}
            </ul>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
