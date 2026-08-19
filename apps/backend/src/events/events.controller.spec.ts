import { Test, TestingModule } from '@nestjs/testing';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { EventsGateway } from './events.gateway';

describe('EventsController', () => {
  let controller: EventsController;
  let service: {
    create: jest.Mock;
    findAll: jest.Mock;
    getAnalytics: jest.Mock;
  };
  let gateway: { broadcastNewEvent: jest.Mock };

  beforeEach(async () => {
    service = {
      create: jest.fn(),
      findAll: jest.fn(),
      getAnalytics: jest.fn(),
    };
    gateway = { broadcastNewEvent: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [EventsController],
      providers: [
        { provide: EventsService, useValue: service },
        { provide: EventsGateway, useValue: gateway },
      ],
    }).compile();

    controller = module.get<EventsController>(EventsController);
  });

  it('creates an event and broadcasts it over the gateway', async () => {
    const dto = {
      id: '11111111-1111-4111-8111-111111111111',
      user_id: 'user-1',
      event_type: 'login',
      payload: {},
      timestamp: '2026-08-19T00:00:00.000Z',
    };
    const created = { ...dto, created_at: '2026-08-19T00:00:01.000Z' };
    service.create.mockResolvedValueOnce(created);

    const result = await controller.create(dto);

    expect(service.create).toHaveBeenCalledWith(dto);
    expect(gateway.broadcastNewEvent).toHaveBeenCalledWith(created);
    expect(result).toEqual(created);
  });

  it('delegates listing to the service with the given query', async () => {
    const query = { page: 2, limit: 10 };
    service.findAll.mockResolvedValueOnce({ data: [], meta: {} });

    const result = await controller.findAll(query);

    expect(service.findAll).toHaveBeenCalledWith(query);
    expect(result).toEqual({ data: [], meta: {} });
  });

  it('defaults analytics window to 24 hours when not provided', async () => {
    service.getAnalytics.mockResolvedValueOnce({
      window_hours: 24,
      total_events: 0,
      counts_by_type: [],
    });

    await controller.getAnalytics({});

    expect(service.getAnalytics).toHaveBeenCalledWith(24);
  });

  it('passes through a custom analytics window', async () => {
    service.getAnalytics.mockResolvedValueOnce({
      window_hours: 48,
      total_events: 0,
      counts_by_type: [],
    });

    await controller.getAnalytics({ hours: 48 });

    expect(service.getAnalytics).toHaveBeenCalledWith(48);
  });
});
