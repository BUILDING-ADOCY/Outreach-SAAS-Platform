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
exports.InventoryStagingTransaction = void 0;
const openapi = require("@nestjs/swagger");
const typeorm_1 = require("typeorm");
const inventory_movement_type_enum_1 = require("../../../common/enums/inventory-movement-type.enum");
const inventory_staging_transaction_status_enum_1 = require("../../../common/enums/inventory-staging-transaction-status.enum");
const bakery_entity_1 = require("../../bakery/entities/bakery.entity");
const location_entity_1 = require("../../location/entities/location.entity");
const inventory_movement_entity_1 = require("../../menu/entities/inventory-movement.entity");
const product_variant_entity_1 = require("../../menu/entities/product-variant.entity");
const product_entity_1 = require("../../menu/entities/product.entity");
const inventory_upload_row_entity_1 = require("./inventory-upload-row.entity");
const inventory_upload_entity_1 = require("./inventory-upload.entity");
let InventoryStagingTransaction = class InventoryStagingTransaction {
    static _OPENAPI_METADATA_FACTORY() {
        return { id: { required: true, type: () => String }, uploadId: { required: true, type: () => String }, upload: { required: true, type: () => require("./inventory-upload.entity").InventoryUpload }, uploadRowId: { required: true, type: () => String }, uploadRow: { required: true, type: () => require("./inventory-upload-row.entity").InventoryUploadRow }, bakeryId: { required: true, type: () => String }, bakery: { required: true, type: () => require("../../bakery/entities/bakery.entity").Bakery }, locationId: { required: true, type: () => String, nullable: true }, location: { required: true, type: () => require("../../location/entities/location.entity").Location, nullable: true }, targetLocationId: { required: true, type: () => String, nullable: true }, targetLocation: { required: true, type: () => require("../../location/entities/location.entity").Location, nullable: true }, productId: { required: true, type: () => String, nullable: true }, product: { required: true, type: () => require("../../menu/entities/product.entity").Product, nullable: true }, productVariantId: { required: true, type: () => String, nullable: true }, productVariant: { required: true, type: () => require("../../menu/entities/product-variant.entity").ProductVariant, nullable: true }, movementType: { required: true, nullable: true, enum: require("../../../common/enums/inventory-movement-type.enum").InventoryMovementType }, quantityChange: { required: true, type: () => Number, nullable: true }, unitCost: { required: true, type: () => Number, nullable: true }, batchCode: { required: true, type: () => String, nullable: true }, manufacturedAt: { required: true, type: () => Date, nullable: true }, expiresAt: { required: true, type: () => Date, nullable: true }, reference: { required: true, type: () => String, nullable: true }, reason: { required: true, type: () => String, nullable: true }, metadata: { required: true, type: () => Object, nullable: true }, status: { required: true, enum: require("../../../common/enums/inventory-staging-transaction-status.enum").InventoryStagingTransactionStatus }, committedMovementId: { required: true, type: () => String, nullable: true }, committedMovement: { required: true, type: () => require("../../menu/entities/inventory-movement.entity").InventoryMovement, nullable: true }, committedAt: { required: true, type: () => Date, nullable: true }, failedAt: { required: true, type: () => Date, nullable: true }, failureReason: { required: true, type: () => String, nullable: true }, createdAt: { required: true, type: () => Date }, updatedAt: { required: true, type: () => Date } };
    }
};
exports.InventoryStagingTransaction = InventoryStagingTransaction;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], InventoryStagingTransaction.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], InventoryStagingTransaction.prototype, "uploadId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => inventory_upload_entity_1.InventoryUpload, (upload) => upload.stagingTransactions, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'uploadId' }),
    __metadata("design:type", inventory_upload_entity_1.InventoryUpload)
], InventoryStagingTransaction.prototype, "upload", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], InventoryStagingTransaction.prototype, "uploadRowId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => inventory_upload_row_entity_1.InventoryUploadRow, (uploadRow) => uploadRow.stagingTransactions, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'uploadRowId' }),
    __metadata("design:type", inventory_upload_row_entity_1.InventoryUploadRow)
], InventoryStagingTransaction.prototype, "uploadRow", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], InventoryStagingTransaction.prototype, "bakeryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => bakery_entity_1.Bakery, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'bakeryId' }),
    __metadata("design:type", bakery_entity_1.Bakery)
], InventoryStagingTransaction.prototype, "bakery", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid', { nullable: true }),
    __metadata("design:type", Object)
], InventoryStagingTransaction.prototype, "locationId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => location_entity_1.Location, {
        nullable: true,
        onDelete: 'SET NULL',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'locationId' }),
    __metadata("design:type", Object)
], InventoryStagingTransaction.prototype, "location", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid', { nullable: true }),
    __metadata("design:type", Object)
], InventoryStagingTransaction.prototype, "targetLocationId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => location_entity_1.Location, {
        nullable: true,
        onDelete: 'SET NULL',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'targetLocationId' }),
    __metadata("design:type", Object)
], InventoryStagingTransaction.prototype, "targetLocation", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid', { nullable: true }),
    __metadata("design:type", Object)
], InventoryStagingTransaction.prototype, "productId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => product_entity_1.Product, {
        nullable: true,
        onDelete: 'SET NULL',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'productId' }),
    __metadata("design:type", Object)
], InventoryStagingTransaction.prototype, "product", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid', { nullable: true }),
    __metadata("design:type", Object)
], InventoryStagingTransaction.prototype, "productVariantId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => product_variant_entity_1.ProductVariant, {
        nullable: true,
        onDelete: 'SET NULL',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'productVariantId' }),
    __metadata("design:type", Object)
], InventoryStagingTransaction.prototype, "productVariant", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: inventory_movement_type_enum_1.InventoryMovementType,
        nullable: true,
    }),
    __metadata("design:type", Object)
], InventoryStagingTransaction.prototype, "movementType", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true }),
    __metadata("design:type", Object)
], InventoryStagingTransaction.prototype, "quantityChange", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'decimal', precision: 10, scale: 2, nullable: true }),
    __metadata("design:type", Object)
], InventoryStagingTransaction.prototype, "unitCost", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true }),
    __metadata("design:type", Object)
], InventoryStagingTransaction.prototype, "batchCode", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Object)
], InventoryStagingTransaction.prototype, "manufacturedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Object)
], InventoryStagingTransaction.prototype, "expiresAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true }),
    __metadata("design:type", Object)
], InventoryStagingTransaction.prototype, "reference", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], InventoryStagingTransaction.prototype, "reason", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], InventoryStagingTransaction.prototype, "metadata", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: inventory_staging_transaction_status_enum_1.InventoryStagingTransactionStatus,
        default: inventory_staging_transaction_status_enum_1.InventoryStagingTransactionStatus.PENDING,
    }),
    __metadata("design:type", String)
], InventoryStagingTransaction.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid', { nullable: true }),
    __metadata("design:type", Object)
], InventoryStagingTransaction.prototype, "committedMovementId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => inventory_movement_entity_1.InventoryMovement, {
        nullable: true,
        onDelete: 'SET NULL',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'committedMovementId' }),
    __metadata("design:type", Object)
], InventoryStagingTransaction.prototype, "committedMovement", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Object)
], InventoryStagingTransaction.prototype, "committedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Object)
], InventoryStagingTransaction.prototype, "failedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], InventoryStagingTransaction.prototype, "failureReason", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], InventoryStagingTransaction.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], InventoryStagingTransaction.prototype, "updatedAt", void 0);
exports.InventoryStagingTransaction = InventoryStagingTransaction = __decorate([
    (0, typeorm_1.Entity)('inventory_staging_transactions'),
    (0, typeorm_1.Index)(['uploadId', 'status']),
    (0, typeorm_1.Index)(['bakeryId', 'locationId'])
], InventoryStagingTransaction);
