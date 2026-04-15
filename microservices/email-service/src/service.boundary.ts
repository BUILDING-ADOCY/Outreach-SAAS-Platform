import type { ServiceBoundary } from '../../shared-kernel/src/service-boundary';

export const emailServiceBoundary: ServiceBoundary = {
  name: 'email-service',
  owns: ['provider adapters', 'email rendering', 'delivery retries'],
  publishes: ['email.sent.v1', 'email.failed.v1'],
  consumes: ['notification.email.dispatch.v1'],
  dependsOn: ['worker-service'],
  extractionReadiness: 'later',
  notes: [
    'Separate provider delivery from notification intent.',
    'Do not let the monolith talk directly to multiple email providers later.',
  ],
};
