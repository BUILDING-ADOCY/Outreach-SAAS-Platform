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
exports.InventoryUploadError = void 0;
const openapi = require("@nestjs/swagger");
const typeorm_1 = require("typeorm");
const inventory_upload_error_severity_enum_1 = require("../../../common/enums/inventory-upload-error-severity.enum");
const bakery_entity_1 = require("../../bakery/entities/bakery.entity");
const inventory_upload_row_entity_1 = require("./inventory-upload-row.entity");
const inventory_upload_entity_1 = require("./inventory-upload.entity");
let InventoryUploadError = class InventoryUploadError {
    static _OPENAPI_METADATA_FACTORY() {
        return { id: { required: true, type: () => String }, uploadId: { required: true, type: () => String }, upload: { required: true, type: () => require("./inventory-upload.entity").InventoryUpload }, bakeryId: { required: true, type: () => String }, bakery: { required: true, type: () => require("../../bakery/entities/bakery.entity").Bakery }, uploadRowId: { required: true, type: () => String, nullable: true }, uploadRow: { required: true, type: () => require("./inventory-upload-row.entity").InventoryUploadRow, nullable: true }, rowNumber: { required: true, type: () => Number, nullable: true }, fieldName: { required: true, type: () => String, nullable: true }, severity: { required: true, enum: require("../../../common/enums/inventory-upload-error-severity.enum").InventoryUploadErrorSeverity }, code: { required: true, type: () => String }, message: { required: true, type: () => String }, details: { required: true, type: () => Object, nullable: true }, createdAt: { required: true, type: () => Date } };
    }
};
exports.InventoryUploadError = InventoryUploadError;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], InventoryUploadError.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], InventoryUploadError.prototype, "uploadId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => inventory_upload_entity_1.InventoryUpload, (upload) => upload.errors, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'uploadId' }),
    __metadata("design:type", inventory_upload_entity_1.InventoryUpload)
], InventoryUploadError.prototype, "upload", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], InventoryUploadError.prototype, "bakeryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => bakery_entity_1.Bakery, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'bakeryId' }),
    __metadata("design:type", bakery_entity_1.Bakery)
], InventoryUploadError.prototype, "bakery", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid', { nullable: true }),
    __metadata("design:type", Object)
], InventoryUploadError.prototype, "uploadRowId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => inventory_upload_row_entity_1.InventoryUploadRow, (uploadRow) => uploadRow.errors, {
        nullable: true,
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'uploadRowId' }),
    __metadata("design:type", Object)
], InventoryUploadError.prototype, "uploadRow", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true }),
    __metadata("design:type", Object)
], InventoryUploadError.prototype, "rowNumber", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 80, nullable: true }),
    __metadata("design:type", Object)
], InventoryUploadError.prototype, "fieldName", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: inventory_upload_error_severity_enum_1.InventoryUploadErrorSeverity,
    }),
    __metadata("design:type", String)
], InventoryUploadError.prototype, "severity", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120 }),
    __metadata("design:type", String)
], InventoryUploadError.prototype, "code", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255 }),
    __metadata("design:type", String)
], InventoryUploadError.prototype, "message", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], InventoryUploadError.prototype, "details", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], InventoryUploadError.prototype, "createdAt", void 0);
exports.InventoryUploadError = InventoryUploadError = __decorate([
    (0, typeorm_1.Entity)('inventory_upload_errors'),
    (0, typeorm_1.Index)(['uploadId', 'severity', 'createdAt'])
], InventoryUploadError);
