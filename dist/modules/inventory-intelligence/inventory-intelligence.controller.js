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
exports.InventoryIntelligenceController = void 0;
const openapi = require("@nestjs/swagger");
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const swagger_1 = require("@nestjs/swagger");
const multer_1 = require("multer");
const current_bakery_decorator_1 = require("../../common/decorators/current-bakery.decorator");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const user_role_enum_1 = require("../../common/enums/user-role.enum");
const bakery_guard_1 = require("../../common/guards/bakery.guard");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
const commit_inventory_upload_dto_1 = require("./dto/commit-inventory-upload.dto");
const query_inventory_uploads_dto_1 = require("./dto/query-inventory-uploads.dto");
const query_upload_preview_dto_1 = require("./dto/query-upload-preview.dto");
const upload_inventory_file_dto_1 = require("./dto/upload-inventory-file.dto");
const inventory_intelligence_service_1 = require("./services/inventory-intelligence.service");
let InventoryIntelligenceController = class InventoryIntelligenceController {
    constructor(inventoryIntelligenceService) {
        this.inventoryIntelligenceService = inventoryIntelligenceService;
    }
    async createUpload(bakeryId, uploadedBy, file, dto, request) {
        return {
            message: 'Inventory upload accepted',
            data: await this.inventoryIntelligenceService.createUpload(bakeryId, uploadedBy, file, dto, request.correlationId),
        };
    }
    async listUploads(bakeryId, query) {
        return {
            message: 'Inventory uploads fetched successfully',
            data: await this.inventoryIntelligenceService.listUploads(bakeryId, query),
        };
    }
    async getUploadPreview(bakeryId, uploadId, query) {
        return {
            message: 'Inventory upload preview fetched successfully',
            data: await this.inventoryIntelligenceService.getUploadPreview(bakeryId, uploadId, query.rowsLimit),
        };
    }
    async commitUpload(bakeryId, user, uploadId, dto, request) {
        return {
            message: 'Inventory upload committed successfully',
            data: await this.inventoryIntelligenceService.commitUpload(bakeryId, uploadId, user.id, user.roles?.length ? user.roles : user.role ? [user.role] : [], dto, request.correlationId),
        };
    }
};
exports.InventoryIntelligenceController = InventoryIntelligenceController;
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Upload an inventory file for staged parsing and validation',
    }),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, swagger_1.ApiBody)({ type: upload_inventory_file_dto_1.UploadInventoryFileDto }),
    (0, swagger_1.ApiCreatedResponse)({
        description: 'Inventory upload accepted and queued for parsing.',
    }),
    (0, common_1.Post)('uploads'),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file', {
        storage: (0, multer_1.memoryStorage)(),
    })),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.UploadedFile)()),
    __param(3, (0, common_1.Body)()),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object, upload_inventory_file_dto_1.UploadInventoryFileDto, Object]),
    __metadata("design:returntype", Promise)
], InventoryIntelligenceController.prototype, "createUpload", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'List recent inventory uploads',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'status',
        required: false,
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Inventory uploads fetched successfully.' }),
    (0, common_1.Get)('uploads'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, query_inventory_uploads_dto_1.QueryInventoryUploadsDto]),
    __metadata("design:returntype", Promise)
], InventoryIntelligenceController.prototype, "listUploads", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Get preview rows, validation errors, mappings, and staged transactions for an upload',
    }),
    (0, swagger_1.ApiParam)({
        name: 'uploadId',
        format: 'uuid',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Inventory upload preview fetched successfully.' }),
    (0, common_1.Get)('uploads/:uploadId'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('uploadId')),
    __param(2, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, query_upload_preview_dto_1.QueryUploadPreviewDto]),
    __metadata("design:returntype", Promise)
], InventoryIntelligenceController.prototype, "getUploadPreview", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Commit a validated inventory upload into stock balances, movements, and notifications',
    }),
    (0, swagger_1.ApiParam)({
        name: 'uploadId',
        format: 'uuid',
    }),
    (0, swagger_1.ApiBody)({ type: commit_inventory_upload_dto_1.CommitInventoryUploadDto }),
    (0, swagger_1.ApiOkResponse)({ description: 'Inventory upload committed successfully.' }),
    (0, common_1.Post)('uploads/:uploadId/commit'),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Param)('uploadId')),
    __param(3, (0, common_1.Body)()),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, String, commit_inventory_upload_dto_1.CommitInventoryUploadDto, Object]),
    __metadata("design:returntype", Promise)
], InventoryIntelligenceController.prototype, "commitUpload", null);
exports.InventoryIntelligenceController = InventoryIntelligenceController = __decorate([
    (0, swagger_1.ApiTags)('Inventory Intelligence'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, bakery_guard_1.BakeryGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF),
    (0, common_1.Controller)('inventory'),
    __metadata("design:paramtypes", [inventory_intelligence_service_1.InventoryIntelligenceService])
], InventoryIntelligenceController);
