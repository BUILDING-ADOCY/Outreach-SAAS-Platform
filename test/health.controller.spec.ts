import { ServiceUnavailableException } from '@nestjs/common';
import type Redis from 'ioredis';
import type { DataSource } from 'typeorm';
import { HealthController } from '../src/modules/health/health.controller';

describe('HealthController', () => {
  const configService = {
    get: jest.fn((key: string, fallback?: unknown) => {
      if (key === 'app.name') {
        return 'Bakestake Backend';
      }

      if (key === 'app.nodeEnv') {
        return 'test';
      }

      return fallback;
    }),
  };

  const dataSource = {
    isInitialized: true,
    query: jest.fn(),
  };

  const identityClientService = {
    getHealth: jest.fn(),
  };

  const redisClient = {
    status: 'ready',
    connect: jest.fn(),
    ping: jest.fn(),
  };

  const controller = new HealthController(
    configService as never,
    dataSource as unknown as DataSource,
    identityClientService as never,
    redisClient as unknown as Redis,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    dataSource.isInitialized = true;
    dataSource.query.mockResolvedValue([{ '?column?': 1 }]);
    identityClientService.getHealth.mockResolvedValue({ status: 'ok' });
    redisClient.status = 'ready';
    redisClient.connect.mockResolvedValue(undefined);
    redisClient.ping.mockResolvedValue('PONG');
  });

  it('returns ready when database, redis, and identity are reachable', async () => {
    const result = await controller.getReadiness();

    expect(result.data.status).toBe('ok');
    expect(result.data.dependencies.database.status).toBe('ok');
    expect(result.data.dependencies.redis.status).toBe('ok');
    expect(result.data.dependencies.identity.status).toBe('ok');
  });

  it('fails readiness when a core dependency is unavailable', async () => {
    redisClient.ping.mockRejectedValue(new Error('redis down'));

    await expect(controller.getReadiness()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
