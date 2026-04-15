import type { ServiceBoundary } from '../../shared-kernel/src/service-boundary';
import { BillingEvents } from '../../shared-kernel/src/events/billing.events';

export const billingServiceBoundary: ServiceBoundary = {
  name: 'billing-service',
  owns: ['subscriptions', 'billing accounts', 'invoice state', 'provider webhooks'],
  publishes: [
    BillingEvents.BillingAccountConnectedV1,
    BillingEvents.InvoicePaidV1,
    BillingEvents.SubscriptionChangedV1,
  ],
  consumes: [],
  dependsOn: ['worker-service'],
  extractionReadiness: 'later',
  notes: [
    'Current order payment orchestration can stay in the monolith.',
    'Platform subscription billing is a separate concern and can be extracted independently.',
  ],
};
