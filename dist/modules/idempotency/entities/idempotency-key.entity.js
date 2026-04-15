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
exports.IdempotencyKeyRecord = void 0;
const openapi = require("@nestjs/swagger");
const typeorm_1 = require("typeorm");
let IdempotencyKeyRecord = class IdempotencyKeyRecord {
    static _OPENAPI_METADATA_FACTORY() {
        return { id: { required: true, type: () => String }, bakeryId: { required: true, type: () => String, nullable: true }, actorIdentityUserId: { required: true, type: () => String, nullable: true }, scope: { required: true, type: () => String }, idempotencyKey: { required: true, type: () => String }, requestHash: { required: true, type: () => String }, requestMethod: { required: true, type: () => String }, requestPath: { required: true, type: () => String }, status: { required: true, type: () => Object }, responseStatusCode: { required: true, type: () => Number, nullable: true }, responseBody: { required: true, type: () => Object, nullable: true }, errorBody: { required: true, type: () => Object, nullable: true }, completedAt: { required: true, type: () => Date, nullable: true }, expiresAt: { required: true, type: () => Date }, createdAt: { required: true, type: () => Date }, updatedAt: { required: true, type: () => Date } };
    }
};
exports.IdempotencyKeyRecord = IdempotencyKeyRecord;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], IdempotencyKeyRecord.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid', { nullable: true }),
    __metadata("design:type", Object)
], IdempotencyKeyRecord.prototype, "bakeryId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, nullable: true }),
    __metadata("design:type", Object)
], IdempotencyKeyRecord.prototype, "actorIdentityUserId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120 }),
    __metadata("design:type", String)
], IdempotencyKeyRecord.prototype, "scope", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120 }),
    __metadata("design:type", String)
], IdempotencyKeyRecord.prototype, "idempotencyKey", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 128 }),
    __metadata("design:type", String)
], IdempotencyKeyRecord.prototype, "requestHash", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 10 }),
    __metadata("design:type", String)
], IdempotencyKeyRecord.prototype, "requestMethod", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255 }),
    __metadata("design:type", String)
], IdempotencyKeyRecord.prototype, "requestPath", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 16 }),
    __metadata("design:type", String)
], IdempotencyKeyRecord.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true }),
    __metadata("design:type", Object)
], IdempotencyKeyRecord.prototype, "responseStatusCode", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], IdempotencyKeyRecord.prototype, "responseBody", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], IdempotencyKeyRecord.prototype, "errorBody", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Object)
], IdempotencyKeyRecord.prototype, "completedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz' }),
    __metadata("design:type", Date)
], IdempotencyKeyRecord.prototype, "expiresAt", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], IdempotencyKeyRecord.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], IdempotencyKeyRecord.prototype, "updatedAt", void 0);
exports.IdempotencyKeyRecord = IdempotencyKeyRecord = __decorate([
    (0, typeorm_1.Entity)('idempotency_keys'),
    (0, typeorm_1.Index)(['scope', 'idempotencyKey'], { unique: true }),
    (0, typeorm_1.Index)(['expiresAt'])
], IdempotencyKeyRecord);
