import { createRedisOptions } from './redis.config';

describe('Redis configuration', () => {
  const originalEnvironment = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnvironment };
  });

  it('uses a local Redis URL by default', () => {
    delete process.env.REDIS_URL;
    delete process.env.REDIS_HOST;
    delete process.env.REDIS_TLS;

    expect(createRedisOptions()).toEqual(
      expect.objectContaining({ host: 'localhost', port: 6379, db: 0, tls: undefined }),
    );
  });

  it('supports an encrypted AWS connection with an auth token', () => {
    process.env.REDIS_URL = 'redis://localhost:6379';
    process.env.REDIS_HOST = 'cache.internal';
    process.env.REDIS_PORT = '6380';
    process.env.REDIS_AUTH_TOKEN = 'secret-token';
    process.env.REDIS_TLS = 'true';

    expect(createRedisOptions()).toEqual(
      expect.objectContaining({
        host: 'cache.internal',
        port: 6380,
        password: 'secret-token',
        tls: {},
      }),
    );
  });
});
