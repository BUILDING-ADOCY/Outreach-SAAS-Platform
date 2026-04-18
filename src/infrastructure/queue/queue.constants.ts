export const APP_QUEUE_NAMES = {
  NOTIFICATIONS: 'notifications',
  INVENTORY_UPLOADS: 'inventory-uploads',
  ANALYTICS: 'analytics-projections',
  POS_SYNC: 'pos-sync',
  WEBHOOKS: 'webhooks',
  DEAD_LETTER: 'dead-letter',
} as const;

export type AppQueueName =
  (typeof APP_QUEUE_NAMES)[keyof typeof APP_QUEUE_NAMES];
