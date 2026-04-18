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
exports.InventoryUpload = void 0;
const openapi = require("@nestjs/swagger");
const typeorm_1 = require("typeorm");
const inventory_upload_status_enum_1 = require("../../../common/enums/inventory-upload-status.enum");
const inventory_upload_type_enum_1 = require("../../../common/enums/inventory-upload-type.enum");
const bakery_entity_1 = require("../../bakery/entities/bakery.entity");
const inventory_staging_transaction_entity_1 = require("./inventory-staging-transaction.entity");
const inventory_upload_error_entity_1 = require("./inventory-upload-error.entity");
const inventory_upload_file_entity_1 = require("./inventory-upload-file.entity");
const inventory_upload_mapping_entity_1 = require("./inventory-upload-mapping.entity");
const inventory_upload_row_entity_1 = require("./inventory-upload-row.entity");
let InventoryUpload = class InventoryUpload {
    static _OPENAPI_METADATA_FACTORY() {
        return { id: { required: true, type: () => String }, bakeryId: { required: true, type: () => String }, bakery: { required: true, type: () => require("../../bakery/entities/bakery.entity").Bakery }, uploadedBy: { required: true, type: () => String, nullable: true }, uploadType: { required: true, nullable: true, enum: require("../../../common/enums/inventory-upload-type.enum").InventoryUploadType }, status: { required: true, enum: require("../../../common/enums/inventory-upload-status.enum").InventoryUploadStatus }, note: { required: true, type: () => String, nullable: true }, parsingSummary: { required: true, type: () => Object, nullable: true }, totalRows: { required: true, type: () => Number }, validRows: { required: true, type: () => Number }, invalidRows: { required: true, type: () => Number }, warningRows: { required: true, type: () => Number }, committedRows: { required: true, type: () => Number }, lastError: { required: true, type: () => String, nullable: true }, committedAt: { required: true, type: () => Date, nullable: true }, failedAt: { required: true, type: () => Date, nullable: true }, files: { required: true, type: () => [require("./inventory-upload-file.entity").InventoryUploadFile] }, rows: { required: true, type: () => [require("./inventory-upload-row.entity").InventoryUploadRow] }, errors: { required: true, type: () => [require("./inventory-upload-error.entity").InventoryUploadError] }, mappings: { required: true, type: () => [require("./inventory-upload-mapping.entity").InventoryUploadMapping] }, stagingTransactions: { required: true, type: () => [require("./inventory-staging-transaction.entity").InventoryStagingTransaction] }, createdAt: { required: true, type: () => Date }, updatedAt: { required: true, type: () => Date } };
    }
};
exports.InventoryUpload = InventoryUpload;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], InventoryUpload.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], InventoryUpload.prototype, "bakeryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => bakery_entity_1.Bakery, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'bakeryId' }),
    __metadata("design:type", bakery_entity_1.Bakery)
], InventoryUpload.prototype, "bakery", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true }),
    __metadata("design:type", Object)
], InventoryUpload.prototype, "uploadedBy", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: inventory_upload_type_enum_1.InventoryUploadType,
        nullable: true,
    }),
    __metadata("design:type", Object)
], InventoryUpload.prototype, "uploadType", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: inventory_upload_status_enum_1.InventoryUploadStatus,
        default: inventory_upload_status_enum_1.InventoryUploadStatus.UPLOADED,
    }),
    __metadata("design:type", String)
], InventoryUpload.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", Object)
], InventoryUpload.prototype, "note", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], InventoryUpload.prototype, "parsingSummary", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], InventoryUpload.prototype, "totalRows", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], InventoryUpload.prototype, "validRows", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], InventoryUpload.prototype, "invalidRows", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], InventoryUpload.prototype, "warningRows", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0 }),
    __metadata("design:type", Number)
], InventoryUpload.prototype, "committedRows", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata("design:type", Object)
], InventoryUpload.prototype, "lastError", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Object)
], InventoryUpload.prototype, "committedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true }),
    __metadata("design:type", Object)
], InventoryUpload.prototype, "failedAt", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => inventory_upload_file_entity_1.InventoryUploadFile, (file) => file.upload),
    __metadata("design:type", Array)
], InventoryUpload.prototype, "files", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => inventory_upload_row_entity_1.InventoryUploadRow, (row) => row.upload),
    __metadata("design:type", Array)
], InventoryUpload.prototype, "rows", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => inventory_upload_error_entity_1.InventoryUploadError, (error) => error.upload),
    __metadata("design:type", Array)
], InventoryUpload.prototype, "errors", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => inventory_upload_mapping_entity_1.InventoryUploadMapping, (mapping) => mapping.upload),
    __metadata("design:type", Array)
], InventoryUpload.prototype, "mappings", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => inventory_staging_transaction_entity_1.InventoryStagingTransaction, (transaction) => transaction.upload),
    __metadata("design:type", Array)
], InventoryUpload.prototype, "stagingTransactions", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], InventoryUpload.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], InventoryUpload.prototype, "updatedAt", void 0);
exports.InventoryUpload = InventoryUpload = __decorate([
    (0, typeorm_1.Entity)('inventory_uploads'),
    (0, typeorm_1.Index)(['bakeryId', 'status', 'createdAt'])
], InventoryUpload);
