import { apiPath, getApiPrefix } from './api-prefix';

describe('API prefix configuration', () => {
  const originalPrefix = process.env.API_PREFIX;

  afterEach(() => {
    if (originalPrefix === undefined) {
      delete process.env.API_PREFIX;
    } else {
      process.env.API_PREFIX = originalPrefix;
    }
  });

  it('uses api by default', () => {
    delete process.env.API_PREFIX;
    expect(getApiPrefix()).toBe('api');
    expect(apiPath('/auth')).toBe('/api/auth');
  });

  it('normalizes configured slashes', () => {
    process.env.API_PREFIX = '/v1/';
    expect(getApiPrefix()).toBe('v1');
    expect(apiPath('health')).toBe('/v1/health');
  });
});
