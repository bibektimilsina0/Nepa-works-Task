import { useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { useQueryClient } from "@tanstack/react-query";
import { getBackendUrl } from "@/lib/api-service";
import type { EventEntity, PaginatedEvents } from "@/lib/types";
import { eventsQueryKeys } from "@/hooks/use-events";
export function useEventsSocket() {
  const queryClient = useQueryClient();
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const socket = io(getBackendUrl(), {
      transports: ["websocket"],
      withCredentials: true,
    });
    socketRef.current = socket;

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));

    socket.on("event.created", (event: EventEntity) => {
      queryClient.setQueriesData<PaginatedEvents>(
        { queryKey: eventsQueryKeys.lists() },
        (current) => {
          if (!current) return current;
          return {
            ...current,
            data: [event, ...current.data].slice(0, current.meta.limit),
            meta: { ...current.meta, total: current.meta.total + 1 },
          };
        },
      );
      queryClient.invalidateQueries({ queryKey: eventsQueryKeys.analytics() });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [queryClient]);

  return { connected };
}
