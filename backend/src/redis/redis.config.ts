import type { RedisOptions } from 'ioredis';

function parseBoolean(value: string | undefined): boolean {
  return value?.toLowerCase() === 'true';
}

export function createRedisOptions(): RedisOptions {
  const redisUrl = new URL(process.env.REDIS_URL ?? 'redis://localhost:6379');
  const tlsEnabled = redisUrl.protocol === 'rediss:' || parseBoolean(process.env.REDIS_TLS);
  const database = redisUrl.pathname.length > 1 ? Number(redisUrl.pathname.slice(1)) : 0;

  return {
    host: process.env.REDIS_HOST ?? redisUrl.hostname,
    port: Number(process.env.REDIS_PORT ?? (redisUrl.port || 6379)),
    username: process.env.REDIS_USERNAME ?? (redisUrl.username || undefined),
    password: process.env.REDIS_AUTH_TOKEN ?? (redisUrl.password || undefined),
    db: Number.isFinite(database) ? database : 0,
    tls: tlsEnabled ? {} : undefined,
  };
}
