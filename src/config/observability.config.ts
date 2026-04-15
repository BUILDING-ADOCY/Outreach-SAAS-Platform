import { registerAs } from '@nestjs/config';

export const observabilityConfig = registerAs('observability', () => ({
  metricsEnabled: (process.env.METRICS_ENABLED ?? 'true') === 'true',
  serviceName: process.env.OTEL_SERVICE_NAME ?? 'bakestake-backend',
}));
