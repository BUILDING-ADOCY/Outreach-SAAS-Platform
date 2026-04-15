export type DomainEventEnvelope<TPayload> = {
  eventId: string;
  eventType: string;
  eventVersion: number;
  occurredAt: string;
  correlationId: string;
  organizationId: string;
  bakeryId?: string;
  payload: TPayload;
};
