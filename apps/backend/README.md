# Real-Time Event Dashboard — Backend

NestJS + Prisma + PostgreSQL (Neon) API for ingesting and querying user activity events,
with a WebSocket channel that pushes newly created events to connected dashboard clients
in real time.

## Architecture

```
src/
├── app.module.ts          Root module: loads env config, rate limiting, DB, feature modules
├── main.ts                Bootstrap: CORS, global ValidationPipe, global exception filter
├── common/
│   └── filters/
│       └── http-exception.filter.ts   Normalizes every error into one JSON shape
├── prisma/
│   ├── prisma.module.ts               @Global module exporting PrismaService
│   └── prisma.service.ts              PrismaClient wrapper (connect/disconnect hooks)
├── generated/prisma/                  Prisma Client output (generated, gitignored)
└── events/
    ├── dto/                           class-validator DTOs for request validation
    ├── entities/event.entity.ts       API response shape (snake_case) typings
    ├── events.controller.ts           REST endpoints under /api/events
    ├── events.service.ts              Prisma Client queries + structured DB error handling
    ├── events.gateway.ts              Socket.IO gateway, broadcasts `event.created`
    └── events.module.ts

prisma/
├── schema.prisma                      Event model, indexes, generator/datasource config
└── migrations/                        SQL migration history (prisma migrate)
```

**Design choices**

- **Prisma ORM.** `PrismaService` extends `PrismaClient` with Nest lifecycle hooks
  (`$connect`/`$disconnect` on module init/destroy). The `Event` model maps camelCase
  fields to the existing snake_case column names (`@map`), and a `toEventEntity()`
  mapper in `EventsService` converts Prisma rows back to the API's snake_case JSON shape
  so the public contract (`user_id`, `event_type`, `created_at`, …) is unaffected by the
  ORM's naming convention.
- **Prisma's generated client targets CJS** (`moduleFormat = "cjs"` in `schema.prisma`)
  and is emitted into `src/generated/prisma` rather than the default project-root
  location — this keeps it inside Jest's `rootDir` and avoids ESM/CJS interop issues
  between Prisma 7's client output and `ts-jest`.
- **Free-text payload search** (`GET /api/events?search=...`) uses a parameterized
  `$queryRaw` fragment (`payload::text ILIKE '%...%'`) rather than Prisma's JSON filters,
  because Prisma's `string_contains` only matches when the JSON value itself is a string
  — it can't search substrings across an arbitrary payload object the way a raw
  `ILIKE` on the serialized JSON can. `event_type`/date-range filters are still built as
  parameterized SQL fragments via `Prisma.sql`/`Prisma.join` alongside it, so the same
  query serves both the filtered `COUNT(*)` and the paginated row fetch consistently.
- **class-validator DTOs + a global `ValidationPipe`** (`whitelist`, `forbidNonWhitelisted`,
  `transform`) reject malformed payloads before they reach the service layer —
  e.g. a non-UUID `id` or missing `event_type` fails with a 400 and a clear message.
- **A single global `HttpExceptionFilter`** normalizes every error (validation failures,
  thrown `HttpException`s, unexpected DB errors) into one JSON shape:
  `{ statusCode, error, message, path, timestamp }`. Unexpected errors are logged
  server-side but never leak internals to the client.
- **`@nestjs/throttler`** enforces 30 requests/minute per IP on all `/api/events*` routes.
- **Real-time push**: `POST /api/events` inserts the row, then calls
  `EventsGateway.broadcastNewEvent()`, which emits an `event.created` Socket.IO event to
  every connected client. The frontend can subscribe to this instead of (or alongside)
  polling.

## Database Schema

Defined in [`prisma/schema.prisma`](prisma/schema.prisma):

```prisma
model Event {
  id        String   @id @db.Uuid
  userId    String   @map("user_id")
  eventType String   @map("event_type")
  payload   Json     @default("{}")
  timestamp DateTime @db.Timestamptz(6)
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  @@index([eventType])
  @@index([timestamp(sort: Desc)])
  @@index([userId])
  @@index([payload], type: Gin)
  @@map("events")
}
```

Indexes: `event_type` (filter), `timestamp DESC` (sort + date-range filter), `user_id`,
and a GIN index on `payload` (backs the payload text search). The corresponding SQL
lives in [`prisma/migrations/20260819000000_init/migration.sql`](prisma/migrations/20260819000000_init/migration.sql).

## API Routes

All routes are prefixed `/api/events` and rate-limited to 30 req/min per IP.

### `POST /api/events`

Ingests one event.

```json
{
  "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "user_id": "user-123",
  "event_type": "login",
  "payload": { "ip": "1.2.3.4" },
  "timestamp": "2026-08-19T10:00:00.000Z"
}
```

- `201 Created` → the saved row.
- `400 Bad Request` → validation failure (missing field, bad UUID, bad ISO date, etc.).
- `409 Conflict` → an event with that `id` already exists.
- `429 Too Many Requests` → rate limit exceeded.

### `GET /api/events`

Query params (all optional): `page` (default 1), `limit` (default 20, max 100),
`event_type`, `search` (matches against payload text), `start_date`, `end_date`
(ISO 8601, inclusive).

```json
{
  "data": [ { "id": "...", "user_id": "...", "event_type": "...", "payload": {}, "timestamp": "...", "created_at": "..." } ],
  "meta": { "page": 1, "limit": 20, "total": 42, "total_pages": 3 }
}
```

### `GET /api/events/analytics`

Query params: `hours` (default 24, max 720) — the look-back window.

```json
{
  "window_hours": 24,
  "total_events": 87,
  "counts_by_type": [
    { "event_type": "login", "count": 40 },
    { "event_type": "click", "count": 47 }
  ]
}
```

### WebSocket

Connect a Socket.IO client to the server's root namespace and listen for `event.created`
to receive newly ingested events without polling.

## Setup

1. **Install dependencies**
   ```bash
   pnpm install
   ```
   (`postinstall` runs `prisma generate` automatically.)

2. **Configure environment** — copy the example and fill in your Neon connection string:
   ```bash
   cp .env.example .env
   ```
   ```
   PORT=3001
   DATABASE_URL=postgresql://<user>:<password>@<host>/<dbname>?sslmode=require
   ```

3. **Run migrations** (creates the `events` table + indexes on the target DB):
   ```bash
   pnpm db:migrate      # prisma migrate dev — applies migrations, prompts for new ones
   # or, in CI/production:
   pnpm db:deploy       # prisma migrate deploy — applies pending migrations only
   ```

4. **Start the server**
   ```bash
   pnpm start:dev
   ```
   The API listens on `http://localhost:3001` (or `$PORT`).

Other useful scripts: `pnpm db:generate` (regenerate the Prisma Client after schema
changes) and `pnpm db:studio` (Prisma Studio, a GUI for browsing the database).

## Testing

```bash
pnpm test        # unit tests: EventsService, EventsController, HttpExceptionFilter
pnpm test:cov     # with coverage
```

Tests mock `PrismaService` so they run without a live database connection, and cover:
the happy path and duplicate-id/DB-failure error paths for `create` (including mapping a
Prisma `P2002` unique-constraint error to a 409), the raw-SQL filter conditions and
pagination/failure handling for `findAll`, aggregation logic for `getAnalytics`, and the
exception filter's response normalization for both validation and unexpected errors.
