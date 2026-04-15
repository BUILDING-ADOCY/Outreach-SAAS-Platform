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
exports.ExternalMapping = void 0;
const openapi = require("@nestjs/swagger");
const typeorm_1 = require("typeorm");
const external_mapping_entity_enum_1 = require("../../../common/enums/external-mapping-entity.enum");
const bakery_entity_1 = require("../../bakery/entities/bakery.entity");
const pos_connection_entity_1 = require("./pos-connection.entity");
let ExternalMapping = class ExternalMapping {
    static _OPENAPI_METADATA_FACTORY() {
        return { id: { required: true, type: () => String }, bakeryId: { required: true, type: () => String }, bakery: { required: true, type: () => require("../../bakery/entities/bakery.entity").Bakery }, connectionId: { required: true, type: () => String }, connection: { required: true, type: () => require("./pos-connection.entity").PosConnection }, entityType: { required: true, enum: require("../../../common/enums/external-mapping-entity.enum").ExternalMappingEntity }, entityId: { required: true, type: () => String }, externalId: { required: true, type: () => String }, metadata: { required: true, type: () => Object, nullable: true }, createdAt: { required: true, type: () => Date }, updatedAt: { required: true, type: () => Date } };
    }
};
exports.ExternalMapping = ExternalMapping;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], ExternalMapping.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], ExternalMapping.prototype, "bakeryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => bakery_entity_1.Bakery, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'bakeryId' }),
    __metadata("design:type", bakery_entity_1.Bakery)
], ExternalMapping.prototype, "bakery", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], ExternalMapping.prototype, "connectionId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => pos_connection_entity_1.PosConnection, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'connectionId' }),
    __metadata("design:type", pos_connection_entity_1.PosConnection)
], ExternalMapping.prototype, "connection", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: external_mapping_entity_enum_1.ExternalMappingEntity,
    }),
    __metadata("design:type", String)
], ExternalMapping.prototype, "entityType", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], ExternalMapping.prototype, "entityId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 160 }),
    __metadata("design:type", String)
], ExternalMapping.prototype, "externalId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], ExternalMapping.prototype, "metadata", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], ExternalMapping.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], ExternalMapping.prototype, "updatedAt", void 0);
exports.ExternalMapping = ExternalMapping = __decorate([
    (0, typeorm_1.Entity)('external_mappings'),
    (0, typeorm_1.Index)(['bakeryId', 'connectionId', 'entityType', 'entityId'], { unique: true }),
    (0, typeorm_1.Index)(['bakeryId', 'connectionId', 'externalId'])
], ExternalMapping);
