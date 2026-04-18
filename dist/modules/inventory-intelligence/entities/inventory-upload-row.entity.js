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
exports.InventoryUploadRow = void 0;
const openapi = require("@nestjs/swagger");
const typeorm_1 = require("typeorm");
const inventory_upload_row_status_enum_1 = require("../../../common/enums/inventory-upload-row-status.enum");
const bakery_entity_1 = require("../../bakery/entities/bakery.entity");
const location_entity_1 = require("../../location/entities/location.entity");
const product_variant_entity_1 = require("../../menu/entities/product-variant.entity");
const product_entity_1 = require("../../menu/entities/product.entity");
const inventory_staging_transaction_entity_1 = require("./inventory-staging-transaction.entity");
const inventory_upload_error_entity_1 = require("./inventory-upload-error.entity");
const inventory_upload_mapping_entity_1 = require("./inventory-upload-mapping.entity");
const inventory_upload_entity_1 = require("./inventory-upload.entity");
let InventoryUploadRow = class InventoryUploadRow {
    static _OPENAPI_METADATA_FACTORY() {
        return { id: { required: true, type: () => String }, uploadId: { required: true, type: () => String }, upload: { required: true, type: () => require("./inventory-upload.entity").InventoryUpload }, bakeryId: { required: true, type: () => String }, bakery: { required: true, type: () => require("../../bakery/entities/bakery.entity").Bakery }, rowNumber: { required: true, type: () => Number }, status: { required: true, enum: require("../../../common/enums/inventory-upload-row-status.enum").InventoryUploadRowStatus }, rawData: { required: true, type: () => Object }, normalizedData: { required: true, type: () => Object, nullable: true }, resolvedProductId: { required: true, type: () => String, nullable: true }, resolvedProduct: { required: true, type: () => require("../../menu/entities/product.entity").Product, nullable: true }, resolvedProductVariantId: { required: true, type: () => String, nullable: true }, resolvedProductVariant: { required: true, type: () => require("../../menu/entities/product-variant.entity").ProductVariant, nullable: true }, resolvedLocationId: { required: true, type: () => String, nullable: true }, resolvedLocation: { required: true, type: () => require("../../location/entities/location.entity").Location, nullable: true }, resolvedTargetLocationId: { required: true, type: () => String, nullable: true }, resolvedTargetLocation: { required: true, type: () => require("../../location/entities/location.entity").Location, nullable: true }, errorCount: { required: true, type: () => Number }, warningCount: { required: true, type: () => Number }, fingerprint: { required: true, type: () => String, nullable: true }, errors: { required: true, type: () => [require("./inventory-upload-error.entity").InventoryUploadError] }, mappings: { required: true, type: () => [require("./inventory-upload-mapping.entity").InventoryUploadMapping] }, stagingTransactions: { required: true, type: () => [require("./inventory-staging-transaction.entity").InventoryStagingTransaction] }, createdAt: { required: true, type: () => Date }, updatedAt: { required: true, type: () => Date } };
    }
};
exports.InventoryUploadRow = InventoryUploadRow;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], InventoryUploadRow.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], InventoryUploadRow.prototype, "uploadId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => inventory_upload_entity_1.InventoryUpload, (upload) => upload.rows, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'uploadId' }),
    __metadata("design:type", inventory_upload_entity_1.InventoryUpload)
], InventoryUploadRow.prototype, "upload", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], InventoryUploadRow.prototype, "bakeryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => bakery_entity_1.Bakery, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'bakeryId' }),
    __metadata("design:type", bakery_entity_1.Bakery)
], InventoryUploadRow.prototype, "bakery", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int' }),
    __metadata("design:type", Number)
], InventoryUploadRow.prototype, "rowNumber", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: inventory_upload_row_status_enum_1.InventoryUploadRowStatus,
    }),
    __metadata("design:type", String)
], InventoryUploadRow.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb' }),
    __metadata("design:type", Object)
], InventoryUploadRow.prototype, "rawData", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], InventoryUploadRow.prototype, "normalizedData", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid', { nullable: true }),
    __metadata("design:type", Object)
], InventoryUploadRow.prototype, "resolvedProductId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => product_entity_1.Product, {
        nullable: true,
        onDelete: 'SET NULL',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'resolvedProductId' }),
    __metadata("design:type", Object)
], InventoryUploadRow.prototype, "resolvedProduct", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid', { nullable: true }),
    __metadata("design:type", Object)
], InventoryUploadRow.prototype, "resolvedProductVariantId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => product_variant_entity_1.ProductVariant, {
        nullable: true,
        onDelete: 'SET NULL',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'resolvedProductVariantId' }),
    __metadata("design:type", Object)
], InventoryUploadRow.prototype, "resolvedProductVariant", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid', { nullable: true }),
    __metadata("design:type", Object)
], InventoryUploadRow.prototype, "resolvedLocationId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => location_entity_1.Location, {
        nullable: true,
        onDelete: 'SET NULL',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'resolvedLocationId' }),
    __metadata("design:type", Object)
], InventoryUploadRow.prototype, "resolvedLocation", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid', { nullable: true }),
    __metadata("design:type", Object)
], InventoryUploadRow.prototype, "resolvedTargetLocationId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => location_entity_1.Location, {
        nullable: true,
        onDelete: 'SET NULL',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'resolvedTargetLocationId' }),
    __metadata("design:type", Object)
], InventoryUploadRow.prototype, "resolvedTargetLocation", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], InventoryUploadRow.prototype, "errorCount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], InventoryUploadRow.prototype, "warningCount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, nullable: true }),
    __metadata("design:type", Object)
], InventoryUploadRow.prototype, "fingerprint", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => inventory_upload_error_entity_1.InventoryUploadError, (error) => error.uploadRow),
    __metadata("design:type", Array)
], InventoryUploadRow.prototype, "errors", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => inventory_upload_mapping_entity_1.InventoryUploadMapping, (mapping) => mapping.uploadRow),
    __metadata("design:type", Array)
], InventoryUploadRow.prototype, "mappings", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => inventory_staging_transaction_entity_1.InventoryStagingTransaction, (transaction) => transaction.uploadRow),
    __metadata("design:type", Array)
], InventoryUploadRow.prototype, "stagingTransactions", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], InventoryUploadRow.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], InventoryUploadRow.prototype, "updatedAt", void 0);
exports.InventoryUploadRow = InventoryUploadRow = __decorate([
    (0, typeorm_1.Entity)('inventory_upload_rows'),
    (0, typeorm_1.Index)(['uploadId', 'rowNumber'], { unique: true }),
    (0, typeorm_1.Index)(['bakeryId', 'status'])
], InventoryUploadRow);
