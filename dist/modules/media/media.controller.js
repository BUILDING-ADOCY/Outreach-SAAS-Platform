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
exports.MediaController = void 0;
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
const create_media_dto_1 = require("./dto/create-media.dto");
const query_media_dto_1 = require("./dto/query-media.dto");
const upload_media_dto_1 = require("./dto/upload-media.dto");
const update_media_dto_1 = require("./dto/update-media.dto");
const media_service_1 = require("./media.service");
let MediaController = class MediaController {
    constructor(mediaService) {
        this.mediaService = mediaService;
    }
    async uploadMedia(bakeryId, uploadedBy, file, dto, request) {
        const hostHeader = request.headers.host;
        if (!hostHeader) {
            throw new common_1.BadRequestException('Request host header is required');
        }
        const forwardedProtocol = request.headers['x-forwarded-proto'];
        const protocolHeader = Array.isArray(forwardedProtocol)
            ? forwardedProtocol[0]
            : forwardedProtocol;
        const protocol = protocolHeader?.split(',')[0]?.trim() || 'http';
        return {
            message: 'Media asset uploaded successfully',
            data: await this.mediaService.uploadMedia(bakeryId, uploadedBy, file, dto, `${protocol}://${hostHeader}`),
        };
    }
    async createMedia(bakeryId, uploadedBy, dto) {
        return {
            message: 'Media asset created successfully',
            data: await this.mediaService.createMedia(bakeryId, uploadedBy, dto),
        };
    }
    async listMedia(bakeryId, query) {
        return {
            message: 'Media assets fetched successfully',
            data: await this.mediaService.listMedia(bakeryId, query),
        };
    }
    async getMedia(bakeryId, mediaId) {
        return {
            message: 'Media asset fetched successfully',
            data: await this.mediaService.getMediaById(bakeryId, mediaId),
        };
    }
    async updateMedia(bakeryId, mediaId, dto) {
        return {
            message: 'Media asset updated successfully',
            data: await this.mediaService.updateMedia(bakeryId, mediaId, dto),
        };
    }
    async removeMedia(bakeryId, mediaId) {
        await this.mediaService.removeMedia(bakeryId, mediaId);
        return {
            message: 'Media asset deleted successfully',
            data: null,
        };
    }
};
exports.MediaController = MediaController;
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Upload a media asset file',
    }),
    (0, swagger_1.ApiConsumes)('multipart/form-data'),
    (0, swagger_1.ApiBody)({ type: upload_media_dto_1.UploadMediaDto }),
    (0, swagger_1.ApiCreatedResponse)({ description: 'Media asset uploaded successfully.' }),
    (0, common_1.Post)('upload'),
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
    __metadata("design:paramtypes", [String, String, Object, upload_media_dto_1.UploadMediaDto, Object]),
    __metadata("design:returntype", Promise)
], MediaController.prototype, "uploadMedia", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Create a media asset record',
    }),
    (0, swagger_1.ApiBody)({ type: create_media_dto_1.CreateMediaDto }),
    (0, swagger_1.ApiCreatedResponse)({ description: 'Media asset created successfully.' }),
    (0, common_1.Post)(),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, create_media_dto_1.CreateMediaDto]),
    __metadata("design:returntype", Promise)
], MediaController.prototype, "createMedia", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'List media assets',
    }),
    (0, common_1.Get)(),
    (0, swagger_1.ApiQuery)({
        name: 'search',
        required: false,
        type: String,
        description: 'Search media by filename or alt text.',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Media assets fetched successfully.' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, query_media_dto_1.QueryMediaDto]),
    __metadata("design:returntype", Promise)
], MediaController.prototype, "listMedia", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Get a media asset by id',
    }),
    (0, common_1.Get)(':id'),
    (0, swagger_1.ApiParam)({
        name: 'id',
        description: 'Media asset id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Media asset fetched successfully.' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], MediaController.prototype, "getMedia", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Update a media asset',
    }),
    (0, common_1.Patch)(':id'),
    (0, swagger_1.ApiParam)({
        name: 'id',
        description: 'Media asset id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiBody)({ type: update_media_dto_1.UpdateMediaDto }),
    (0, swagger_1.ApiOkResponse)({ description: 'Media asset updated successfully.' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, update_media_dto_1.UpdateMediaDto]),
    __metadata("design:returntype", Promise)
], MediaController.prototype, "updateMedia", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Delete a media asset',
    }),
    (0, common_1.Delete)(':id'),
    (0, swagger_1.ApiParam)({
        name: 'id',
        description: 'Media asset id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Media asset deleted successfully.' }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], MediaController.prototype, "removeMedia", null);
exports.MediaController = MediaController = __decorate([
    (0, swagger_1.ApiTags)('Media'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, bakery_guard_1.BakeryGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF),
    (0, common_1.Controller)('media'),
    __metadata("design:paramtypes", [media_service_1.MediaService])
], MediaController);
