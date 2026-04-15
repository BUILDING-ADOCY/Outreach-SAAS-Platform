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
exports.LocationController = void 0;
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
const create_location_dto_1 = require("./dto/create-location.dto");
const update_location_dto_1 = require("./dto/update-location.dto");
const location_service_1 = require("./location.service");
let LocationController = class LocationController {
    constructor(locationService) {
        this.locationService = locationService;
    }
    async listLocations(bakeryId) {
        return {
            message: 'Locations fetched successfully',
            data: await this.locationService.listLocations(bakeryId),
        };
    }
    async getLocation(bakeryId, locationId) {
        return {
            message: 'Location fetched successfully',
            data: await this.locationService.getLocationById(bakeryId, locationId),
        };
    }
    async createLocation(bakeryId, actorIdentityUserId, dto, request) {
        return {
            message: 'Location created successfully',
            data: await this.locationService.createLocation(bakeryId, dto, actorIdentityUserId, request.correlationId),
        };
    }
    async updateLocation(bakeryId, locationId, actorIdentityUserId, dto, request) {
        return {
            message: 'Location updated successfully',
            data: await this.locationService.updateLocation(bakeryId, locationId, dto, actorIdentityUserId, request.correlationId),
        };
    }
    async deleteLocation(bakeryId, locationId, actorIdentityUserId, request) {
        await this.locationService.removeLocation(bakeryId, locationId, actorIdentityUserId, request.correlationId);
        return {
            message: 'Location deleted successfully',
            data: { id: locationId },
        };
    }
};
exports.LocationController = LocationController;
__decorate([
    (0, swagger_1.ApiOkResponse)({ description: 'Locations fetched successfully.' }),
    (0, common_1.Get)(),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], LocationController.prototype, "listLocations", null);
__decorate([
    (0, swagger_1.ApiOkResponse)({ description: 'Location fetched successfully.' }),
    (0, common_1.Get)(':id'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], LocationController.prototype, "getLocation", null);
__decorate([
    (0, swagger_1.ApiCreatedResponse)({ description: 'Location created successfully.' }),
    (0, common_1.Post)(),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('identityUserId')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, create_location_dto_1.CreateLocationDto, Object]),
    __metadata("design:returntype", Promise)
], LocationController.prototype, "createLocation", null);
__decorate([
    (0, swagger_1.ApiOkResponse)({ description: 'Location updated successfully.' }),
    (0, common_1.Patch)(':id'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, current_user_decorator_1.CurrentUser)('identityUserId')),
    __param(3, (0, common_1.Body)()),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object, update_location_dto_1.UpdateLocationDto, Object]),
    __metadata("design:returntype", Promise)
], LocationController.prototype, "updateLocation", null);
__decorate([
    (0, swagger_1.ApiOkResponse)({ description: 'Location deleted successfully.' }),
    (0, common_1.Delete)(':id'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, current_user_decorator_1.CurrentUser)('identityUserId')),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object, Object]),
    __metadata("design:returntype", Promise)
], LocationController.prototype, "deleteLocation", null);
exports.LocationController = LocationController = __decorate([
    (0, swagger_1.ApiTags)('Locations'),
    (0, common_1.Controller)('locations'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, bakery_guard_1.BakeryGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF),
    __metadata("design:paramtypes", [location_service_1.LocationService])
], LocationController);
