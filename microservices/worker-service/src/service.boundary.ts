import type { ServiceBoundary } from '../../shared-kernel/src/service-boundary';
import { OrderEvents } from '../../shared-kernel/src/events/order.events';
import { CatalogEvents } from '../../shared-kernel/src/events/catalog.events';

export const workerServiceBoundary: ServiceBoundary = {
  name: 'worker-service',
  owns: ['background jobs', 'retries', 'dead-letter handling', 'scheduled tasks'],
  publishes: ['worker.job.completed.v1', 'worker.job.failed.v1'],
  consumes: [
    OrderEvents.OrderCreatedV1,
    OrderEvents.OrderPaidV1,
    CatalogEvents.InventoryAdjustedV1,
  ],
  dependsOn: [],
  extractionReadiness: 'now',
  notes: [
    'This is a low-risk extraction path for async work.',
    'It can own report refreshes, notification dispatch, and reconciliation jobs.',
  ],
};
