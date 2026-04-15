import type { ServiceBoundary } from '../../shared-kernel/src/service-boundary';
import { OrderEvents } from '../../shared-kernel/src/events/order.events';
import { CatalogEvents } from '../../shared-kernel/src/events/catalog.events';

export const analyticsServiceBoundary: ServiceBoundary = {
  name: 'analytics-service',
  owns: ['reporting projections', 'time-series aggregates', 'warehouse exports'],
  publishes: ['analytics.snapshot.refreshed.v1'],
  consumes: [
    OrderEvents.OrderCreatedV1,
    OrderEvents.OrderCancelledV1,
    OrderEvents.OrderPaidV1,
    CatalogEvents.InventoryAdjustedV1,
  ],
  dependsOn: ['worker-service'],
  extractionReadiness: 'now',
  notes: [
    'Analytics is a good first extraction because it is projection-heavy and read-oriented.',
    'Keep write-side order logic in the monolith.',
  ],
};
