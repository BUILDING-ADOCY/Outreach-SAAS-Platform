import { registerAs } from '@nestjs/config';

export const queueConfig = registerAs('queue', () => ({
  workersEnabled: (process.env.ENABLE_QUEUE_WORKERS ?? 'true') === 'true',
  defaultAttempts: parseInt(process.env.QUEUE_DEFAULT_ATTEMPTS ?? '3', 10),
  defaultBackoffMs: parseInt(
    process.env.QUEUE_DEFAULT_BACKOFF_MS ?? '5000',
    10,
  ),
}));
