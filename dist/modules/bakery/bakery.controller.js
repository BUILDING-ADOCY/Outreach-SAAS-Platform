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
exports.BakeryController = void 0;
const openapi = require("@nestjs/swagger");
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const current_bakery_decorator_1 = require("../../common/decorators/current-bakery.decorator");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const user_role_enum_1 = require("../../common/enums/user-role.enum");
const bakery_guard_1 = require("../../common/guards/bakery.guard");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
const update_billing_status_dto_1 = require("./dto/update-billing-status.dto");
const update_bakery_profile_dto_1 = require("./dto/update-bakery-profile.dto");
const update_bakery_settings_dto_1 = require("./dto/update-bakery-settings.dto");
const bakery_service_1 = require("./bakery.service");
let BakeryController = class BakeryController {
    constructor(bakeryService) {
        this.bakeryService = bakeryService;
    }
    async getBakeryProfile(bakeryId) {
        return {
            message: 'Bakery profile fetched successfully',
            data: await this.bakeryService.getBakeryProfile(bakeryId),
        };
    }
    async updateBakeryProfile(bakeryId, identityUserId, updateDto, request) {
        return {
            message: 'Bakery profile updated successfully',
            data: await this.bakeryService.updateBakeryProfile(bakeryId, updateDto, identityUserId, request.correlationId),
        };
    }
    async getBakerySettings(bakeryId) {
        return {
            message: 'Bakery settings fetched successfully',
            data: await this.bakeryService.getBakerySettings(bakeryId),
        };
    }
    async updateBakerySettings(bakeryId, identityUserId, updateDto, request) {
        return {
            message: 'Bakery settings updated successfully',
            data: await this.bakeryService.updateBakerySettings(bakeryId, updateDto, identityUserId, request.correlationId),
        };
    }
    async updateBillingStatus(bakeryId, identityUserId, updateDto, request) {
        return {
            message: 'Bakery billing configuration updated successfully',
            data: await this.bakeryService.updateBillingStatus(bakeryId, updateDto, identityUserId, request.correlationId),
        };
    }
    async acceptTerms(bakeryId, identityUserId, request) {
        return {
            message: 'Bakery terms accepted successfully',
            data: await this.bakeryService.acceptTerms(bakeryId, identityUserId, request.correlationId),
        };
    }
    async getPublishEligibility(bakeryId, request) {
        return {
            message: 'Bakery publish eligibility fetched successfully',
            data: await this.bakeryService.getPublishEligibility(bakeryId, request.correlationId),
        };
    }
    async publishBakery(bakeryId, identityUserId, request) {
        return {
            message: 'Bakery storefront published successfully',
            data: await this.bakeryService.publishBakery(bakeryId, identityUserId, request.correlationId),
        };
    }
    async unpublishBakery(bakeryId, identityUserId, request) {
        return {
            message: 'Bakery storefront unpublished successfully',
            data: await this.bakeryService.unpublishBakery(bakeryId, identityUserId, request.correlationId),
        };
    }
};
exports.BakeryController = BakeryController;
__decorate([
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF),
    (0, swagger_1.ApiOperation)({
        summary: 'Get the current bakery profile',
    }),
    (0, common_1.Get)('profile'),
    (0, swagger_1.ApiOkResponse)({ description: 'Bakery profile returned successfully.' }),
    (0, swagger_1.ApiUnauthorizedResponse)({ description: 'A valid bearer token is required.' }),
    (0, swagger_1.ApiForbiddenResponse)({
        description: 'The user does not have access to this bakery resource.',
    }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], BakeryController.prototype, "getBakeryProfile", null);
__decorate([
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN),
    (0, swagger_1.ApiOperation)({
        summary: 'Update the current bakery profile',
    }),
    (0, common_1.Patch)('profile'),
    (0, swagger_1.ApiBody)({ type: update_bakery_profile_dto_1.UpdateBakeryProfileDto }),
    (0, swagger_1.ApiOkResponse)({ description: 'Bakery profile updated successfully.' }),
    (0, swagger_1.ApiUnauthorizedResponse)({ description: 'A valid bearer token is required.' }),
    (0, swagger_1.ApiForbiddenResponse)({
        description: 'Only owner and admin users can update bakery profile details.',
    }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('identityUserId')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, update_bakery_profile_dto_1.UpdateBakeryProfileDto, Object]),
    __metadata("design:returntype", Promise)
], BakeryController.prototype, "updateBakeryProfile", null);
__decorate([
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF),
    (0, swagger_1.ApiOperation)({
        summary: 'Get bakery settings',
    }),
    (0, common_1.Get)('settings'),
    (0, swagger_1.ApiOkResponse)({ description: 'Bakery settings returned successfully.' }),
    (0, swagger_1.ApiUnauthorizedResponse)({ description: 'A valid bearer token is required.' }),
    (0, swagger_1.ApiForbiddenResponse)({
        description: 'The user does not have access to this bakery resource.',
    }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], BakeryController.prototype, "getBakerySettings", null);
__decorate([
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN),
    (0, swagger_1.ApiOperation)({
        summary: 'Update bakery settings',
    }),
    (0, common_1.Patch)('settings'),
    (0, swagger_1.ApiBody)({ type: update_bakery_settings_dto_1.UpdateBakerySettingsDto }),
    (0, swagger_1.ApiOkResponse)({ description: 'Bakery settings updated successfully.' }),
    (0, swagger_1.ApiUnauthorizedResponse)({ description: 'A valid bearer token is required.' }),
    (0, swagger_1.ApiForbiddenResponse)({
        description: 'Only owner and admin users can update bakery settings.',
    }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('identityUserId')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, update_bakery_settings_dto_1.UpdateBakerySettingsDto, Object]),
    __metadata("design:returntype", Promise)
], BakeryController.prototype, "updateBakerySettings", null);
__decorate([
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN),
    (0, swagger_1.ApiOperation)({
        summary: 'Mark bakery payment account configuration status',
    }),
    (0, common_1.Post)('billing/configuration'),
    (0, swagger_1.ApiBody)({ type: update_billing_status_dto_1.UpdateBillingStatusDto }),
    (0, swagger_1.ApiCreatedResponse)({
        description: 'Bakery billing configuration updated successfully.',
    }),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('identityUserId')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, update_billing_status_dto_1.UpdateBillingStatusDto, Object]),
    __metadata("design:returntype", Promise)
], BakeryController.prototype, "updateBillingStatus", null);
__decorate([
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN),
    (0, swagger_1.ApiOperation)({
        summary: 'Accept bakery platform terms',
    }),
    (0, common_1.Post)('accept-terms'),
    (0, swagger_1.ApiOkResponse)({ description: 'Bakery terms accepted successfully.' }),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('identityUserId')),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], BakeryController.prototype, "acceptTerms", null);
__decorate([
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN),
    (0, swagger_1.ApiOperation)({
        summary: 'Get storefront publish eligibility',
    }),
    (0, common_1.Get)('publish-eligibility'),
    (0, swagger_1.ApiOkResponse)({
        description: 'Bakery publish eligibility returned successfully.',
    }),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], BakeryController.prototype, "getPublishEligibility", null);
__decorate([
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN),
    (0, swagger_1.ApiOperation)({
        summary: 'Publish the bakery storefront',
    }),
    (0, common_1.Post)('publish'),
    (0, swagger_1.ApiOkResponse)({ description: 'Bakery storefront published successfully.' }),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('identityUserId')),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], BakeryController.prototype, "publishBakery", null);
__decorate([
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN),
    (0, swagger_1.ApiOperation)({
        summary: 'Unpublish the bakery storefront',
    }),
    (0, common_1.Post)('unpublish'),
    (0, swagger_1.ApiOkResponse)({ description: 'Bakery storefront unpublished successfully.' }),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('identityUserId')),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], BakeryController.prototype, "unpublishBakery", null);
exports.BakeryController = BakeryController = __decorate([
    (0, swagger_1.ApiTags)('Bakery'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, bakery_guard_1.BakeryGuard, roles_guard_1.RolesGuard),
    (0, common_1.Controller)('bakery'),
    __metadata("design:paramtypes", [bakery_service_1.BakeryService])
], BakeryController);
