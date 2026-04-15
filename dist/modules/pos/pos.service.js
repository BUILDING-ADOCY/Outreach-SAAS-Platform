"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PosService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const audit_service_1 = require("../audit/audit.service");
const queue_service_1 = require("../../infrastructure/queue/queue.service");
const queue_constants_1 = require("../../infrastructure/queue/queue.constants");
const external_mapping_entity_1 = require("./entities/external-mapping.entity");
const pos_connection_entity_1 = require("./entities/pos-connection.entity");
const sync_job_entity_1 = require("./entities/sync-job.entity");
const sync_job_status_enum_1 = require("../../common/enums/sync-job-status.enum");
let PosService = class PosService {
    constructor(connectionRepository, mappingRepository, syncJobRepository, queueService, auditService) {
        this.connectionRepository = connectionRepository;
        this.mappingRepository = mappingRepository;
        this.syncJobRepository = syncJobRepository;
        this.queueService = queueService;
        this.auditService = auditService;
    }
    async listConnections(bakeryId) {
        return this.connectionRepository.find({
            where: {
                bakeryId,
            },
            order: {
                createdAt: 'DESC',
            },
        });
    }
    async createConnection(bakeryId, dto, actorIdentityUserId, correlationId) {
        const connection = await this.connectionRepository.save(this.connectionRepository.create({
            bakeryId,
            provider: dto.provider,
            displayName: dto.displayName.trim(),
            scopes: dto.scopes?.trim() ?? null,
            credentials: dto.credentials ?? null,
        }));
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
    async updateConnection(bakeryId, connectionId, dto, actorIdentityUserId, correlationId) {
        const connection = await this.connectionRepository.findOne({
            where: {
                id: connectionId,
                bakeryId,
            },
        });
        if (!connection) {
            throw new common_1.NotFoundException('POS connection not found');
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
    async createMapping(bakeryId, dto) {
        const connection = await this.connectionRepository.findOne({
            where: {
                id: dto.connectionId,
                bakeryId,
            },
        });
        if (!connection) {
            throw new common_1.NotFoundException('POS connection not found');
        }
        return this.mappingRepository.save(this.mappingRepository.create({
            bakeryId,
            connectionId: connection.id,
            entityType: dto.entityType,
            entityId: dto.entityId,
            externalId: dto.externalId.trim(),
            metadata: dto.metadata ?? null,
        }));
    }
    async listMappings(bakeryId, connectionId) {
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
    async createSyncJob(bakeryId, dto, actorIdentityUserId, correlationId) {
        const connection = await this.connectionRepository.findOne({
            where: {
                id: dto.connectionId,
                bakeryId,
            },
        });
        if (!connection) {
            throw new common_1.NotFoundException('POS connection not found');
        }
        const job = await this.syncJobRepository.save(this.syncJobRepository.create({
            bakeryId,
            connectionId: connection.id,
            jobType: dto.jobType.trim(),
            status: sync_job_status_enum_1.SyncJobStatus.PENDING,
            payload: dto.payload ?? null,
        }));
        await this.queueService.enqueue(queue_constants_1.APP_QUEUE_NAMES.POS_SYNC, dto.jobType, {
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
};
exports.PosService = PosService;
exports.PosService = PosService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(pos_connection_entity_1.PosConnection)),
    __param(1, (0, typeorm_1.InjectRepository)(external_mapping_entity_1.ExternalMapping)),
    __param(2, (0, typeorm_1.InjectRepository)(sync_job_entity_1.SyncJob)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        queue_service_1.AppQueueService,
        audit_service_1.AuditService])
], PosService);
