import { Test, TestingModule } from '@nestjs/testing';
import {
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { EventsService } from './events.service';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '../generated/prisma/client';

describe('EventsService', () => {
  let service: EventsService;
  let prisma: {
    event: {
      create: jest.Mock;
      count: jest.Mock;
      findMany: jest.Mock;
      groupBy: jest.Mock;
    };
    $queryRaw: jest.Mock;
  };

  beforeEach(async () => {
    prisma = {
      event: {
        create: jest.fn(),
        count: jest.fn(),
        findMany: jest.fn(),
        groupBy: jest.fn(),
      },
      $queryRaw: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [EventsService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<EventsService>(EventsService);
  });

  describe('create', () => {
    const dto = {
      id: '11111111-1111-4111-8111-111111111111',
      user_id: 'user-1',
      event_type: 'login',
      payload: { foo: 'bar' },
      timestamp: '2026-08-19T00:00:00.000Z',
    };

    it('inserts and returns the created event mapped to snake_case', async () => {
      prisma.event.create.mockResolvedValueOnce({
        id: dto.id,
        userId: dto.user_id,
        eventType: dto.event_type,
        payload: dto.payload,
        timestamp: new Date(dto.timestamp),
        createdAt: new Date('2026-08-19T00:00:01.000Z'),
      });

      const result = await service.create(dto);

      expect(prisma.event.create).toHaveBeenCalledWith({
        data: {
          id: dto.id,
          userId: dto.user_id,
          eventType: dto.event_type,
          payload: dto.payload,
          timestamp: new Date(dto.timestamp),
        },
      });
      expect(result).toEqual({
        id: dto.id,
        user_id: dto.user_id,
        event_type: dto.event_type,
        payload: dto.payload,
        timestamp: dto.timestamp,
        created_at: '2026-08-19T00:00:01.000Z',
      });
    });

    it('throws ConflictException on duplicate id', async () => {
      const error = new Prisma.PrismaClientKnownRequestError(
        'Unique constraint failed',
        { code: 'P2002', clientVersion: '7.9.1' },
      );
      prisma.event.create.mockRejectedValueOnce(error);

      await expect(service.create(dto)).rejects.toBeInstanceOf(
        ConflictException,
      );
    });

    it('throws InternalServerErrorException on unexpected DB error', async () => {
      prisma.event.create.mockRejectedValueOnce(new Error('connection lost'));

      await expect(service.create(dto)).rejects.toBeInstanceOf(
        InternalServerErrorException,
      );
    });
  });

  describe('findAll', () => {
    it('applies pagination defaults and returns meta', async () => {
      prisma.$queryRaw
        .mockResolvedValueOnce([{ count: 2n }])
        .mockResolvedValueOnce([
          {
            id: '1',
            userId: 'u1',
            eventType: 'login',
            payload: {},
            timestamp: new Date(),
            createdAt: new Date(),
          },
          {
            id: '2',
            userId: 'u2',
            eventType: 'logout',
            payload: {},
            timestamp: new Date(),
            createdAt: new Date(),
          },
        ]);

      const result = await service.findAll({});

      expect(result.meta).toEqual({
        page: 1,
        limit: 20,
        total: 2,
        total_pages: 1,
      });
      expect(result.data).toHaveLength(2);
    });

    it('includes event_type and payload search conditions in the raw query', async () => {
      prisma.$queryRaw
        .mockResolvedValueOnce([{ count: 0n }])
        .mockResolvedValueOnce([]);

      await service.findAll({
        event_type: 'login',
        search: 'foo',
        page: 2,
        limit: 10,
      });

      const call = prisma.$queryRaw.mock.calls[0] as unknown[];
      const whereFragment = call[1] as { sql: string; values: unknown[] };
      expect(whereFragment.sql).toContain('event_type = ');
      expect(whereFragment.sql).toContain('payload::text ILIKE ');
      expect(whereFragment.values).toEqual(
        expect.arrayContaining(['login', '%foo%']),
      );
    });

    it('throws InternalServerErrorException when the query fails', async () => {
      prisma.$queryRaw.mockRejectedValueOnce(new Error('db down'));

      await expect(service.findAll({})).rejects.toBeInstanceOf(
        InternalServerErrorException,
      );
    });
  });

  describe('getAnalytics', () => {
    it('aggregates counts by type and totals them', async () => {
      prisma.event.groupBy.mockResolvedValueOnce([
        { eventType: 'login', _count: { _all: 5 } },
        { eventType: 'logout', _count: { _all: 3 } },
      ]);

      const result = await service.getAnalytics(24);

      expect(result).toEqual({
        window_hours: 24,
        total_events: 8,
        counts_by_type: [
          { event_type: 'login', count: 5 },
          { event_type: 'logout', count: 3 },
        ],
      });
    });

    it('throws InternalServerErrorException when the query fails', async () => {
      prisma.event.groupBy.mockRejectedValueOnce(new Error('db down'));

      await expect(service.getAnalytics(24)).rejects.toBeInstanceOf(
        InternalServerErrorException,
      );
    });
  });
});
