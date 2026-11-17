import {
  type DynamicModule,
  Inject,
  Injectable,
  Module,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { createPrismaClient, type PrismaClient } from './index.js';

/** DI token for the shared PrismaClient. Inject with @Inject(PRISMA). */
export const PRISMA = Symbol('PRISMA');

@Injectable()
class PrismaShutdown implements OnApplicationShutdown {
  constructor(
    @Inject(PRISMA) private readonly prisma: PrismaClient,
    @InjectPinoLogger('PrismaModule') private readonly logger: PinoLogger,
  ) {}

  async onApplicationShutdown(signal?: string): Promise<void> {
    this.logger.info({ signal }, 'shutting down: closing database connections');
    await this.prisma.$disconnect();
  }
}

/** One PrismaClient per process, closed on shutdown. Used by the api and the worker. */
@Module({})
export class PrismaModule {
  static forRoot(databaseUrl: string): DynamicModule {
    return {
      module: PrismaModule,
      global: true,
      providers: [
        { provide: PRISMA, useFactory: () => createPrismaClient(databaseUrl) },
        PrismaShutdown,
      ],
      exports: [PRISMA],
    };
  }
}
