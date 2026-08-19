import { useMemo } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ALL_TYPES = "__all__";

interface EventFiltersProps {
  eventTypes: string[];
  eventType: string;
  onEventTypeChange: (value: string) => void;
  search: string;
  onSearchChange: (value: string) => void;
}

export function EventFilters({
  eventTypes,
  eventType,
  onEventTypeChange,
  search,
  onSearchChange,
}: EventFiltersProps) {
  const items = useMemo(
    () => ({
      [ALL_TYPES]: "All event types",
      ...Object.fromEntries(eventTypes.map((type) => [type, type])),
    }),
    [eventTypes],
  );

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search payload text…"
          className="pl-9"
        />
      </div>

      <Select
        items={items}
        value={eventType || ALL_TYPES}
        onValueChange={(value) =>
          onEventTypeChange(!value || value === ALL_TYPES ? "" : value)
        }
      >
        <SelectTrigger className="w-full sm:w-48">
          <SelectValue placeholder="All event types" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_TYPES}>All event types</SelectItem>
          {eventTypes.map((type) => (
            <SelectItem key={type} value={type}>
              {type}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
