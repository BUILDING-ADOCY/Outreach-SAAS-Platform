import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from './entities/audit-log.entity';

export interface AuditRecordInput {
  bakeryId?: string | null;
  actorIdentityUserId?: string | null;
  actorEmail?: string | null;
  action: string;
  entityType?: string | null;
  entityId?: string | null;
  correlationId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  beforeSnapshot?: Record<string, unknown> | null;
  afterSnapshot?: Record<string, unknown> | null;
  metadata?: Record<string, unknown> | null;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
  ) {}

  async record(input: AuditRecordInput): Promise<AuditLog> {
    const log = this.auditLogRepository.create({
      bakeryId: input.bakeryId ?? null,
      actorIdentityUserId: input.actorIdentityUserId ?? null,
      actorEmail: input.actorEmail ?? null,
      action: input.action,
      entityType: input.entityType ?? null,
      entityId: input.entityId ?? null,
      correlationId: input.correlationId ?? null,
      ipAddress: input.ipAddress ?? null,
      userAgent: input.userAgent ?? null,
      beforeSnapshot: input.beforeSnapshot ?? null,
      afterSnapshot: input.afterSnapshot ?? null,
      metadata: input.metadata ?? null,
    });

    const saved = await this.auditLogRepository.save(log);

    this.logger.log(
      JSON.stringify({
        type: 'audit',
        action: saved.action,
        entityType: saved.entityType,
        entityId: saved.entityId,
        bakeryId: saved.bakeryId,
        actorIdentityUserId: saved.actorIdentityUserId,
        correlationId: saved.correlationId,
      }),
    );

    return saved;
  }
}
