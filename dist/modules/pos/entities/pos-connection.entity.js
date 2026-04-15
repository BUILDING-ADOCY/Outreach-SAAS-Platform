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
exports.PosConnection = void 0;
const openapi = require("@nestjs/swagger");
const typeorm_1 = require("typeorm");
const pos_connection_status_enum_1 = require("../../../common/enums/pos-connection-status.enum");
const pos_provider_enum_1 = require("../../../common/enums/pos-provider.enum");
const bakery_entity_1 = require("../../bakery/entities/bakery.entity");
let PosConnection = class PosConnection {
    static _OPENAPI_METADATA_FACTORY() {
        return { id: { required: true, type: () => String }, bakeryId: { required: true, type: () => String }, bakery: { required: true, type: () => require("../../bakery/entities/bakery.entity").Bakery }, provider: { required: true, enum: require("../../../common/enums/pos-provider.enum").PosProvider }, displayName: { required: true, type: () => String }, status: { required: true, enum: require("../../../common/enums/pos-connection-status.enum").PosConnectionStatus }, credentials: { required: true, type: () => Object, nullable: true }, scopes: { required: true, type: () => String, nullable: true }, lastSyncedAt: { required: true, type: () => Date, nullable: true }, createdAt: { required: true, type: () => Date }, updatedAt: { required: true, type: () => Date } };
    }
};
exports.PosConnection = PosConnection;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], PosConnection.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], PosConnection.prototype, "bakeryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => bakery_entity_1.Bakery, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'bakeryId' }),
    __metadata("design:type", bakery_entity_1.Bakery)
], PosConnection.prototype, "bakery", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: pos_provider_enum_1.PosProvider,
    }),
    __metadata("design:type", String)
], PosConnection.prototype, "provider", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 160 }),
    __metadata("design:type", String)
], PosConnection.prototype, "displayName", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: pos_connection_status_enum_1.PosConnectionStatus,
        default: pos_connection_status_enum_1.PosConnectionStatus.ACTIVE,
    }),
    __metadata("design:type", String)
], PosConnection.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], PosConnection.prototype, "credentials", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], PosConnection.prototype, "scopes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Object)
], PosConnection.prototype, "lastSyncedAt", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], PosConnection.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], PosConnection.prototype, "updatedAt", void 0);
exports.PosConnection = PosConnection = __decorate([
    (0, typeorm_1.Entity)('pos_connections'),
    (0, typeorm_1.Index)(['bakeryId', 'provider'])
], PosConnection);
