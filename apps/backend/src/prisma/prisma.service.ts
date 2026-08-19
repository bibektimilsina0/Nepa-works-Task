import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaNeon } from '@prisma/adapter-neon';
import { PrismaClient } from '../generated/prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  constructor(configService: ConfigService) {
    const connectionString = configService.get<string>('DATABASE_URL');
    super({ adapter: new PrismaNeon({ connectionString }) });

    if (!connectionString) {
      this.logger.warn(
        'DATABASE_URL is not set. Database connections will fail until it is configured.',
      );
    }
  }

  async onModuleInit() {
    try {
      await this.$connect();
      this.logger.log('Database connection established');
    } catch (err) {
      this.logger.error('Failed to connect to the database', err as Error);
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
