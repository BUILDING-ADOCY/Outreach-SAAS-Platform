import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditService } from '../audit/audit.service';
import { AppQueueService } from '../../infrastructure/queue/queue.service';
import { APP_QUEUE_NAMES } from '../../infrastructure/queue/queue.constants';
import { CreateExternalMappingDto } from './dto/create-external-mapping.dto';
import { CreatePosConnectionDto } from './dto/create-pos-connection.dto';
import { CreateSyncJobDto } from './dto/create-sync-job.dto';
import { UpdatePosConnectionDto } from './dto/update-pos-connection.dto';
import { ExternalMapping } from './entities/external-mapping.entity';
import { PosConnection } from './entities/pos-connection.entity';
import { SyncJob } from './entities/sync-job.entity';
import { SyncJobStatus } from '../../common/enums/sync-job-status.enum';

@Injectable()
export class PosService {
  constructor(
    @InjectRepository(PosConnection)
    private readonly connectionRepository: Repository<PosConnection>,
    @InjectRepository(ExternalMapping)
    private readonly mappingRepository: Repository<ExternalMapping>,
    @InjectRepository(SyncJob)
    private readonly syncJobRepository: Repository<SyncJob>,
    private readonly queueService: AppQueueService,
    private readonly auditService: AuditService,
  ) {}

  async listConnections(bakeryId: string): Promise<PosConnection[]> {
    return this.connectionRepository.find({
      where: {
        bakeryId,
      },
      order: {
        createdAt: 'DESC',
      },
    });
  }

  async createConnection(
    bakeryId: string,
    dto: CreatePosConnectionDto,
    actorIdentityUserId?: string,
    correlationId?: string,
  ): Promise<PosConnection> {
    const connection = await this.connectionRepository.save(
      this.connectionRepository.create({
        bakeryId,
        provider: dto.provider,
        displayName: dto.displayName.trim(),
        scopes: dto.scopes?.trim() ?? null,
        credentials: dto.credentials ?? null,
      }),
    );

    await this.auditService.record({
      bakeryId,
      actorIdentityUserId: actorIdentityUserId ?? null,
      action: 'pos.connection.created',
      entityType: 'pos_connection',
      entityId: connection.id,
      correlationId: correlationId ?? null,
      afterSnapshot: {
        provider: connection.provider,
        displayName: connection.displayName,
      },
    });

    return connection;
  }

  async updateConnection(
    bakeryId: string,
    connectionId: string,
    dto: UpdatePosConnectionDto,
    actorIdentityUserId?: string,
    correlationId?: string,
  ): Promise<PosConnection> {
    const connection = await this.connectionRepository.findOne({
      where: {
        id: connectionId,
        bakeryId,
      },
    });

    if (!connection) {
      throw new NotFoundException('POS connection not found');
    }

    if (dto.displayName !== undefined) {
      connection.displayName = dto.displayName.trim();
    }
    if (dto.status !== undefined) {
      connection.status = dto.status;
    }
    if (dto.scopes !== undefined) {
      connection.scopes = dto.scopes?.trim() ?? null;
    }
    if (dto.credentials !== undefined) {
      connection.credentials = dto.credentials ?? null;
    }

    const saved = await this.connectionRepository.save(connection);

    await this.auditService.record({
      bakeryId,
      actorIdentityUserId: actorIdentityUserId ?? null,
      action: 'pos.connection.updated',
      entityType: 'pos_connection',
      entityId: saved.id,
      correlationId: correlationId ?? null,
      afterSnapshot: {
        status: saved.status,
        displayName: saved.displayName,
      },
    });

    return saved;
  }

  async createMapping(
    bakeryId: string,
    dto: CreateExternalMappingDto,
  ): Promise<ExternalMapping> {
    const connection = await this.connectionRepository.findOne({
      where: {
        id: dto.connectionId,
        bakeryId,
      },
    });

    if (!connection) {
      throw new NotFoundException('POS connection not found');
    }

    return this.mappingRepository.save(
      this.mappingRepository.create({
        bakeryId,
        connectionId: connection.id,
        entityType: dto.entityType,
        entityId: dto.entityId,
        externalId: dto.externalId.trim(),
        metadata: dto.metadata ?? null,
      }),
    );
  }

  async listMappings(
    bakeryId: string,
    connectionId: string,
  ): Promise<ExternalMapping[]> {
    return this.mappingRepository.find({
      where: {
        bakeryId,
        connectionId,
      },
      order: {
        createdAt: 'DESC',
      },
    });
  }

  async createSyncJob(
    bakeryId: string,
    dto: CreateSyncJobDto,
    actorIdentityUserId?: string,
    correlationId?: string,
  ): Promise<SyncJob> {
    const connection = await this.connectionRepository.findOne({
      where: {
        id: dto.connectionId,
        bakeryId,
      },
    });

    if (!connection) {
      throw new NotFoundException('POS connection not found');
    }

    const job = await this.syncJobRepository.save(
      this.syncJobRepository.create({
        bakeryId,
        connectionId: connection.id,
        jobType: dto.jobType.trim(),
        status: SyncJobStatus.PENDING,
        payload: dto.payload ?? null,
      }),
    );

    await this.queueService.enqueue(APP_QUEUE_NAMES.POS_SYNC, dto.jobType, {
      jobId: job.id,
      connectionId: job.connectionId,
      bakeryId,
      payload: job.payload ?? {},
    });

    await this.auditService.record({
      bakeryId,
      actorIdentityUserId: actorIdentityUserId ?? null,
      action: 'pos.sync.created',
      entityType: 'sync_job',
      entityId: job.id,
      correlationId: correlationId ?? null,
      afterSnapshot: {
        jobType: job.jobType,
      },
    });

    return job;
  }
}
