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
exports.InventoryUploadMapping = void 0;
const openapi = require("@nestjs/swagger");
const typeorm_1 = require("typeorm");
const bakery_entity_1 = require("../../bakery/entities/bakery.entity");
const inventory_upload_row_entity_1 = require("./inventory-upload-row.entity");
const inventory_upload_entity_1 = require("./inventory-upload.entity");
let InventoryUploadMapping = class InventoryUploadMapping {
    static _OPENAPI_METADATA_FACTORY() {
        return { id: { required: true, type: () => String }, uploadId: { required: true, type: () => String }, upload: { required: true, type: () => require("./inventory-upload.entity").InventoryUpload }, bakeryId: { required: true, type: () => String }, bakery: { required: true, type: () => require("../../bakery/entities/bakery.entity").Bakery }, uploadRowId: { required: true, type: () => String, nullable: true }, uploadRow: { required: true, type: () => require("./inventory-upload-row.entity").InventoryUploadRow, nullable: true }, mappingType: { required: true, type: () => String }, sourceValue: { required: true, type: () => String }, resolvedEntityType: { required: true, type: () => String, nullable: true }, resolvedEntityId: { required: true, type: () => String, nullable: true }, strategy: { required: true, type: () => String }, confidence: { required: true, type: () => Number }, isApplied: { required: true, type: () => Boolean }, createdAt: { required: true, type: () => Date } };
    }
};
exports.InventoryUploadMapping = InventoryUploadMapping;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], InventoryUploadMapping.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], InventoryUploadMapping.prototype, "uploadId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => inventory_upload_entity_1.InventoryUpload, (upload) => upload.mappings, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'uploadId' }),
    __metadata("design:type", inventory_upload_entity_1.InventoryUpload)
], InventoryUploadMapping.prototype, "upload", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], InventoryUploadMapping.prototype, "bakeryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => bakery_entity_1.Bakery, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'bakeryId' }),
    __metadata("design:type", bakery_entity_1.Bakery)
], InventoryUploadMapping.prototype, "bakery", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid', { nullable: true }),
    __metadata("design:type", Object)
], InventoryUploadMapping.prototype, "uploadRowId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => inventory_upload_row_entity_1.InventoryUploadRow, (uploadRow) => uploadRow.mappings, {
        nullable: true,
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'uploadRowId' }),
    __metadata("design:type", Object)
], InventoryUploadMapping.prototype, "uploadRow", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 60 }),
    __metadata("design:type", String)
], InventoryUploadMapping.prototype, "mappingType", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255 }),
    __metadata("design:type", String)
], InventoryUploadMapping.prototype, "sourceValue", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 60, nullable: true }),
    __metadata("design:type", Object)
], InventoryUploadMapping.prototype, "resolvedEntityType", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true }),
    __metadata("design:type", Object)
], InventoryUploadMapping.prototype, "resolvedEntityId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 80 }),
    __metadata("design:type", String)
], InventoryUploadMapping.prototype, "strategy", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 5, scale: 2, default: 1 }),
    __metadata("design:type", Number)
], InventoryUploadMapping.prototype, "confidence", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: true }),
    __metadata("design:type", Boolean)
], InventoryUploadMapping.prototype, "isApplied", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], InventoryUploadMapping.prototype, "createdAt", void 0);
exports.InventoryUploadMapping = InventoryUploadMapping = __decorate([
    (0, typeorm_1.Entity)('inventory_upload_mappings'),
    (0, typeorm_1.Index)(['uploadId', 'mappingType'])
], InventoryUploadMapping);
