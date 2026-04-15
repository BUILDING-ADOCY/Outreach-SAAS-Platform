import type { ServiceBoundary } from '../../shared-kernel/src/service-boundary';
import { OrderEvents } from '../../shared-kernel/src/events/order.events';

export const notificationServiceBoundary: ServiceBoundary = {
  name: 'notification-service',
  owns: [
    'notification preferences',
    'delivery orchestration',
    'template routing',
  ],
  publishes: ['notification.delivery.succeeded.v1', 'notification.delivery.failed.v1'],
  consumes: [
    OrderEvents.OrderCreatedV1,
    OrderEvents.OrderStatusChangedV1,
    OrderEvents.OrderPaidV1,
  ],
  dependsOn: ['email-service', 'worker-service'],
  extractionReadiness: 'later',
  notes: [
    'Keep order creation synchronous in the monolith.',
    'Extract only the async notification fan-out path first.',
  ],
};
