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
Object.defineProperty(exports, "__esModule", { value: true });
exports.SyncJob = void 0;
const openapi = require("@nestjs/swagger");
const typeorm_1 = require("typeorm");
const sync_job_status_enum_1 = require("../../../common/enums/sync-job-status.enum");
const bakery_entity_1 = require("../../bakery/entities/bakery.entity");
const pos_connection_entity_1 = require("./pos-connection.entity");
let SyncJob = class SyncJob {
    static _OPENAPI_METADATA_FACTORY() {
        return { id: { required: true, type: () => String }, bakeryId: { required: true, type: () => String }, bakery: { required: true, type: () => require("../../bakery/entities/bakery.entity").Bakery }, connectionId: { required: true, type: () => String }, connection: { required: true, type: () => require("./pos-connection.entity").PosConnection }, jobType: { required: true, type: () => String }, status: { required: true, enum: require("../../../common/enums/sync-job-status.enum").SyncJobStatus }, attempts: { required: true, type: () => Number }, lastError: { required: true, type: () => String, nullable: true }, payload: { required: true, type: () => Object, nullable: true }, startedAt: { required: true, type: () => Date, nullable: true }, completedAt: { required: true, type: () => Date, nullable: true }, createdAt: { required: true, type: () => Date }, updatedAt: { required: true, type: () => Date } };
    }
};
exports.SyncJob = SyncJob;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], SyncJob.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], SyncJob.prototype, "bakeryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => bakery_entity_1.Bakery, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'bakeryId' }),
    __metadata("design:type", bakery_entity_1.Bakery)
], SyncJob.prototype, "bakery", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], SyncJob.prototype, "connectionId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => pos_connection_entity_1.PosConnection, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'connectionId' }),
    __metadata("design:type", pos_connection_entity_1.PosConnection)
], SyncJob.prototype, "connection", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120 }),
    __metadata("design:type", String)
], SyncJob.prototype, "jobType", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: sync_job_status_enum_1.SyncJobStatus,
        default: sync_job_status_enum_1.SyncJobStatus.PENDING,
    }),
    __metadata("design:type", String)
], SyncJob.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], SyncJob.prototype, "attempts", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], SyncJob.prototype, "lastError", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], SyncJob.prototype, "payload", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Object)
], SyncJob.prototype, "startedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Object)
], SyncJob.prototype, "completedAt", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], SyncJob.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], SyncJob.prototype, "updatedAt", void 0);
exports.SyncJob = SyncJob = __decorate([
    (0, typeorm_1.Entity)('sync_jobs'),
    (0, typeorm_1.Index)(['bakeryId', 'connectionId', 'status'])
], SyncJob);
