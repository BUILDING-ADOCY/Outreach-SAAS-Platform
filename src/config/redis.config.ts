import { registerAs } from '@nestjs/config';

export const REDIS_CLIENT = 'REDIS_CLIENT';

export const redisConfig = registerAs('redis', () => ({
  host: process.env.REDIS_HOST ?? 'localhost',
  port: parseInt(process.env.REDIS_PORT ?? '6379', 10),
}));
