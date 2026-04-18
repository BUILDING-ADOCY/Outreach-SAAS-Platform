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
exports.PromotionController = void 0;
const openapi = require("@nestjs/swagger");
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const current_bakery_decorator_1 = require("../../common/decorators/current-bakery.decorator");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const user_role_enum_1 = require("../../common/enums/user-role.enum");
const bakery_guard_1 = require("../../common/guards/bakery.guard");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
const create_promotion_dto_1 = require("./dto/create-promotion.dto");
const update_promotion_dto_1 = require("./dto/update-promotion.dto");
const promotion_service_1 = require("./promotion.service");
let PromotionController = class PromotionController {
    constructor(promotionService) {
        this.promotionService = promotionService;
    }
    async listPromotions(bakeryId) {
        return {
            message: 'Promotions fetched successfully',
            data: await this.promotionService.listPromotions(bakeryId),
        };
    }
    async getPromotion(bakeryId, promotionId) {
        return {
            message: 'Promotion fetched successfully',
            data: await this.promotionService.getPromotionById(bakeryId, promotionId),
        };
    }
    async createPromotion(bakeryId, dto) {
        return {
            message: 'Promotion created successfully',
            data: await this.promotionService.createPromotion(bakeryId, dto),
        };
    }
    async updatePromotion(bakeryId, promotionId, dto) {
        return {
            message: 'Promotion updated successfully',
            data: await this.promotionService.updatePromotion(bakeryId, promotionId, dto),
        };
    }
    async removePromotion(bakeryId, promotionId) {
        await this.promotionService.removePromotion(bakeryId, promotionId);
        return {
            message: 'Promotion deleted successfully',
            data: null,
        };
    }
};
exports.PromotionController = PromotionController;
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'List bakery promotions',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Promotions fetched successfully.' }),
    (0, common_1.Get)(),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], PromotionController.prototype, "listPromotions", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Get a promotion by id',
    }),
    (0, swagger_1.ApiParam)({
        name: 'id',
        description: 'Promotion id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Promotion fetched successfully.' }),
    (0, common_1.Get)(':id'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], PromotionController.prototype, "getPromotion", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Create a promotion',
    }),
    (0, swagger_1.ApiBody)({ type: create_promotion_dto_1.CreatePromotionDto }),
    (0, swagger_1.ApiCreatedResponse)({ description: 'Promotion created successfully.' }),
    (0, common_1.Post)(),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, create_promotion_dto_1.CreatePromotionDto]),
    __metadata("design:returntype", Promise)
], PromotionController.prototype, "createPromotion", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Update a promotion',
    }),
    (0, swagger_1.ApiParam)({
        name: 'id',
        description: 'Promotion id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiBody)({ type: update_promotion_dto_1.UpdatePromotionDto }),
    (0, swagger_1.ApiOkResponse)({ description: 'Promotion updated successfully.' }),
    (0, common_1.Patch)(':id'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, update_promotion_dto_1.UpdatePromotionDto]),
    __metadata("design:returntype", Promise)
], PromotionController.prototype, "updatePromotion", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Delete a promotion',
    }),
    (0, swagger_1.ApiParam)({
        name: 'id',
        description: 'Promotion id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Promotion deleted successfully.' }),
    (0, common_1.Delete)(':id'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], PromotionController.prototype, "removePromotion", null);
exports.PromotionController = PromotionController = __decorate([
    (0, swagger_1.ApiTags)('Promotions'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, bakery_guard_1.BakeryGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF),
    (0, common_1.Controller)('promotions'),
    __metadata("design:paramtypes", [promotion_service_1.PromotionService])
], PromotionController);
