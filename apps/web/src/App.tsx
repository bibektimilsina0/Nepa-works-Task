import { useMemo, useState } from "react";
import { EventFilters } from "@/components/dashboard/EventFilters";
import { ActivityFeed } from "@/components/dashboard/ActivityFeed";
import { AnalyticsCard } from "@/components/dashboard/AnalyticsCard";
import { AddEventDialog } from "@/components/dashboard/AddEventDialog";
import { useAnalytics, useEvents } from "@/hooks/use-events";
import { useEventsSocket } from "@/hooks/use-events-socket";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

const KNOWN_EVENT_TYPES = [
  "login",
  "logout",
  "click",
  "page_view",
  "purchase",
  "signup",
];

function App() {
  const [eventType, setEventType] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);

  const query = useMemo(
    () => ({
      event_type: eventType || undefined,
      search: debouncedSearch || undefined,
      limit: 50,
    }),
    [eventType, debouncedSearch],
  );

  const eventsQuery = useEvents(query);
  const analyticsQuery = useAnalytics(24);
  useEventsSocket();

  const eventTypes = useMemo(() => {
    const fromFeed = eventsQuery.data?.data.map((e) => e.event_type) ?? [];
    return Array.from(new Set([...KNOWN_EVENT_TYPES, ...fromFeed])).sort();
  }, [eventsQuery.data]);

  return (
    <div className="mx-auto flex min-h-svh max-w-6xl flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Event Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Live user activity, filtered in real time.
          </p>
        </div>
        <AddEventDialog />
      </header>

      <EventFilters
        eventTypes={eventTypes}
        eventType={eventType}
        onEventTypeChange={setEventType}
        search={search}
        onSearchChange={setSearch}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[2fr_1fr]">
        <ActivityFeed
          events={eventsQuery.data?.data}
          isLoading={eventsQuery.isLoading}
          isError={eventsQuery.isError}
          total={eventsQuery.data?.meta.total}
        />
        <AnalyticsCard
          analytics={analyticsQuery.data}
          isLoading={analyticsQuery.isLoading}
          isError={analyticsQuery.isError}
        />
      </div>
    </div>
  );
}

export default App;
