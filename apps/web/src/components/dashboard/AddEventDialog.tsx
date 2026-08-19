import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCreateEvent } from "@/hooks/use-events";

// Mirrors the backend's CreateEventDto (id/timestamp are generated on submit,
// not user-entered) — payload is edited as JSON text and parsed/validated here.
const formSchema = z.object({
  user_id: z.string().trim().min(1, "User ID is required"),
  event_type: z.string().trim().min(1, "Event type is required"),
  payload: z
    .string()
    .trim()
    .refine(
      (value) => {
        if (!value) return true;
        try {
          const parsed: unknown = JSON.parse(value);
          return (
            typeof parsed === "object" &&
            parsed !== null &&
            !Array.isArray(parsed)
          );
        } catch {
          return false;
        }
      },
      { message: "Payload must be valid JSON object, e.g. {\"key\": \"value\"}" },
    ),
});

type FormValues = z.infer<typeof formSchema>;

export function AddEventDialog() {
  const [open, setOpen] = useState(false);
  const createEvent = useCreateEvent();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { user_id: "", event_type: "", payload: "" },
  });

  const onSubmit = form.handleSubmit((values) => {
    createEvent.mutate(
      {
        id: crypto.randomUUID(),
        user_id: values.user_id,
        event_type: values.event_type,
        payload: values.payload ? JSON.parse(values.payload) : {},
        timestamp: new Date().toISOString(),
      },
      {
        onSuccess: () => {
          form.reset();
          setOpen(false);
        },
      },
    );
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          form.reset();
          createEvent.reset();
        }
      }}
    >
      <DialogTrigger render={<Button />}>
        <Plus />
        New Event
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <form onSubmit={onSubmit}>
          <DialogHeader>
            <DialogTitle>Log a new event</DialogTitle>
            <DialogDescription>
              Posts to <code>POST /api/events</code>. Appears in the feed
              instantly via the live socket.
            </DialogDescription>
          </DialogHeader>

          <FieldGroup className="py-4">
            <Field data-invalid={!!form.formState.errors.user_id}>
              <FieldLabel htmlFor="user_id">User ID</FieldLabel>
              <Input
                id="user_id"
                placeholder="user-123"
                autoComplete="off"
                {...form.register("user_id")}
              />
              <FieldError errors={[form.formState.errors.user_id]} />
            </Field>

            <Field data-invalid={!!form.formState.errors.event_type}>
              <FieldLabel htmlFor="event_type">Event type</FieldLabel>
              <Input
                id="event_type"
                placeholder="login"
                autoComplete="off"
                {...form.register("event_type")}
              />
              <FieldError errors={[form.formState.errors.event_type]} />
            </Field>

            <Field data-invalid={!!form.formState.errors.payload}>
              <FieldLabel htmlFor="payload">Payload (JSON, optional)</FieldLabel>
              <Textarea
                id="payload"
                placeholder='{"ip": "1.2.3.4"}'
                rows={4}
                className="font-mono text-xs"
                {...form.register("payload")}
              />
              <FieldError errors={[form.formState.errors.payload]} />
            </Field>

            {createEvent.isError && (
              <p className="text-sm text-destructive">
                {createEvent.error instanceof Error
                  ? createEvent.error.message
                  : "Failed to create event."}
              </p>
            )}
          </FieldGroup>

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              Cancel
            </DialogClose>
            <Button type="submit" disabled={createEvent.isPending}>
              {createEvent.isPending ? "Saving…" : "Save event"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
