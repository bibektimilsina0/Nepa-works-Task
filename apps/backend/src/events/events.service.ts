import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Event as PrismaEvent, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEventDto } from './dto/create-event.dto';
import { QueryEventsDto } from './dto/query-events.dto';
import {
  AnalyticsResult,
  EventEntity,
  PaginatedResult,
} from './entities/event.entity';

/** Prisma error code for a unique constraint violation. */
const PRISMA_UNIQUE_CONSTRAINT_VIOLATION = 'P2002';

/** Maps a Prisma row (camelCase columns) to the API's snake_case shape. */
function toEventEntity(row: PrismaEvent): EventEntity {
  return {
    id: row.id,
    user_id: row.userId,
    event_type: row.eventType,
    payload: row.payload as Record<string, unknown>,
    timestamp: row.timestamp.toISOString(),
    created_at: row.createdAt.toISOString(),
  };
}

@Injectable()
export class EventsService {
  private readonly logger = new Logger(EventsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateEventDto): Promise<EventEntity> {
    try {
      const created = await this.prisma.event.create({
        data: {
          id: dto.id,
          userId: dto.user_id,
          eventType: dto.event_type,
          payload: dto.payload as Prisma.InputJsonValue,
          timestamp: new Date(dto.timestamp),
        },
      });
      return toEventEntity(created);
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === PRISMA_UNIQUE_CONSTRAINT_VIOLATION
      ) {
        throw new ConflictException(
          `An event with id "${dto.id}" already exists`,
        );
      }
      this.logger.error('Failed to insert event', err as Error);
      throw new InternalServerErrorException(
        'Could not save event due to a database error',
      );
    }
  }

  async findAll(query: QueryEventsDto): Promise<PaginatedResult<EventEntity>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const conditions: Prisma.Sql[] = [];
    if (query.event_type) {
      conditions.push(Prisma.sql`event_type = ${query.event_type}`);
    }
    if (query.start_date) {
      conditions.push(Prisma.sql`timestamp >= ${new Date(query.start_date)}`);
    }
    if (query.end_date) {
      conditions.push(Prisma.sql`timestamp <= ${new Date(query.end_date)}`);
    }
    if (query.search) {
      conditions.push(Prisma.sql`payload::text ILIKE ${`%${query.search}%`}`);
    }

    const whereClause = conditions.length
      ? Prisma.sql`WHERE ${Prisma.join(conditions, ' AND ')}`
      : Prisma.empty;

    try {
      const [countRows, rows] = await Promise.all([
        this.prisma.$queryRaw<
          [{ count: bigint }]
        >`SELECT COUNT(*) AS count FROM events ${whereClause}`,
        this.prisma.$queryRaw<
          PrismaEvent[]
        >`SELECT id, user_id AS "userId", event_type AS "eventType", payload, timestamp, created_at AS "createdAt"
          FROM events
          ${whereClause}
          ORDER BY timestamp DESC
          LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
      ]);

      const total = Number(countRows[0]?.count ?? 0);

      return {
        data: rows.map(toEventEntity),
        meta: {
          page,
          limit,
          total,
          total_pages: Math.max(1, Math.ceil(total / limit)),
        },
      };
    } catch (err) {
      this.logger.error('Failed to fetch events', err as Error);
      throw new InternalServerErrorException(
        'Could not retrieve events due to a database error',
      );
    }
  }

  async getAnalytics(hours: number): Promise<AnalyticsResult> {
    try {
      const since = new Date(Date.now() - hours * 60 * 60 * 1000);

      const grouped = await this.prisma.event.groupBy({
        by: ['eventType'],
        where: { timestamp: { gte: since } },
        _count: { _all: true },
        orderBy: { _count: { eventType: 'desc' } },
      });

      const counts_by_type = grouped.map((row) => ({
        event_type: row.eventType,
        count: row._count._all,
      }));

      return {
        window_hours: hours,
        total_events: counts_by_type.reduce((sum, r) => sum + r.count, 0),
        counts_by_type,
      };
    } catch (err) {
      this.logger.error('Failed to compute analytics', err as Error);
      throw new InternalServerErrorException(
        'Could not compute analytics due to a database error',
      );
    }
  }
}
