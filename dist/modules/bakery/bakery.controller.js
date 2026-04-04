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
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const current_bakery_decorator_1 = require("../../common/decorators/current-bakery.decorator");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const user_role_enum_1 = require("../../common/enums/user-role.enum");
const bakery_guard_1 = require("../../common/guards/bakery.guard");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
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
    async updateBakeryProfile(bakeryId, updateDto) {
        return {
            message: 'Bakery profile updated successfully',
            data: await this.bakeryService.updateBakeryProfile(bakeryId, updateDto),
        };
    }
    async getBakerySettings(bakeryId) {
        return {
            message: 'Bakery settings fetched successfully',
            data: await this.bakeryService.getBakerySettings(bakeryId),
        };
    }
    async updateBakerySettings(bakeryId, updateDto) {
        return {
            message: 'Bakery settings updated successfully',
            data: await this.bakeryService.updateBakerySettings(bakeryId, updateDto),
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
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_bakery_profile_dto_1.UpdateBakeryProfileDto]),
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
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_bakery_settings_dto_1.UpdateBakerySettingsDto]),
    __metadata("design:returntype", Promise)
], BakeryController.prototype, "updateBakerySettings", null);
exports.BakeryController = BakeryController = __decorate([
    (0, swagger_1.ApiTags)('Bakery'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, bakery_guard_1.BakeryGuard, roles_guard_1.RolesGuard),
    (0, common_1.Controller)('bakery'),
    __metadata("design:paramtypes", [bakery_service_1.BakeryService])
], BakeryController);
