import { Injectable, Logger } from '@nestjs/common';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class BusinessAuditService {
  private readonly logger = new Logger(BusinessAuditService.name);

  constructor(private readonly auditService: AuditService) {}

  log(event: {
    action: string;
    correlationId?: string;
    identityUserId?: string;
    identityOrganizationId?: string;
    bakeryId?: string;
    metadata?: Record<string, unknown>;
  }): void {
    void this.auditService.record({
      bakeryId: event.bakeryId ?? null,
      actorIdentityUserId: event.identityUserId ?? null,
      action: event.action,
      entityType: event.identityOrganizationId ? 'identity_organization' : null,
      entityId: event.identityOrganizationId ?? null,
      correlationId: event.correlationId ?? null,
      metadata: event.metadata ?? null,
    });

    this.logger.log(
      JSON.stringify({
        type: 'business_audit',
        ...event,
      }),
    );
  }
}
