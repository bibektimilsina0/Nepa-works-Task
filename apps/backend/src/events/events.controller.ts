import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { EventsService } from './events.service';
import { EventsGateway } from './events.gateway';
import { CreateEventDto } from './dto/create-event.dto';
import { QueryEventsDto } from './dto/query-events.dto';
import { AnalyticsQueryDto } from './dto/analytics-query.dto';

@Controller('api/events')
export class EventsController {
  constructor(
    private readonly eventsService: EventsService,
    private readonly eventsGateway: EventsGateway,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async create(@Body() dto: CreateEventDto) {
    const event = await this.eventsService.create(dto);
    this.eventsGateway.broadcastNewEvent(event);
    return event;
  }

  @Get()
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  findAll(@Query() query: QueryEventsDto) {
    return this.eventsService.findAll(query);
  }

  @Get('analytics')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  getAnalytics(@Query() query: AnalyticsQueryDto) {
    return this.eventsService.getAnalytics(query.hours ?? 24);
  }
}
