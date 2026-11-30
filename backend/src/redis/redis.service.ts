import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';
import { createRedisOptions } from './redis.config';





@Injectable()
export class RedisService extends Redis implements OnModuleDestroy {
  constructor() {
    super(createRedisOptions());
  }

  onModuleDestroy(): void {
    this.disconnect();
  }
}
