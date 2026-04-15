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
exports.RolesGuard = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const identity_client_service_1 = require("../../modules/identity-client/identity-client.service");
const identity_client_error_1 = require("../../modules/identity-client/errors/identity-client.error");
const roles_decorator_1 = require("../decorators/roles.decorator");
const user_role_enum_1 = require("../enums/user-role.enum");
let RolesGuard = class RolesGuard {
    constructor(reflector, identityClientService) {
        this.reflector = reflector;
        this.identityClientService = identityClientService;
    }
    async canActivate(context) {
        const requiredRoles = this.reflector.getAllAndOverride(roles_decorator_1.ROLES_KEY, [context.getHandler(), context.getClass()]);
        if (!requiredRoles || requiredRoles.length === 0) {
            return true;
        }
        const request = context.switchToHttp().getRequest();
        const user = request.user;
        const userRoles = request.user?.roles?.length
            ? request.user.roles
            : request.user?.role
                ? [request.user.role]
                : [];
        if (!user) {
            throw new common_1.ForbiddenException('Authenticated user context is required');
        }
        try {
            const permissionResult = await this.identityClientService.checkPermission({
                userId: user.identityUserId,
                organizationId: user.identityOrganizationId,
                allowedRoles: requiredRoles.map((role) => this.mapRole(role)),
            }, request.correlationId);
            if (!permissionResult.authorized) {
                throw new common_1.ForbiddenException('Insufficient permissions for this resource');
            }
        }
        catch (error) {
            if (error instanceof common_1.ForbiddenException ||
                (error instanceof identity_client_error_1.IdentityClientError && error.statusCode < 500)) {
                throw error;
            }
        }
        if (userRoles.length === 0 ||
            !requiredRoles.some((requiredRole) => userRoles.includes(requiredRole))) {
            throw new common_1.ForbiddenException('Insufficient permissions for this resource');
        }
        return true;
    }
    mapRole(role) {
        switch (role) {
            case user_role_enum_1.UserRole.PLATFORM_ADMIN:
                return 'platform_admin';
            case user_role_enum_1.UserRole.OWNER:
                return 'merchant_owner';
            case user_role_enum_1.UserRole.ADMIN:
                return 'merchant_admin';
            case user_role_enum_1.UserRole.STAFF:
            case user_role_enum_1.UserRole.CUSTOMER:
            default:
                return 'merchant_staff';
        }
    }
};
exports.RolesGuard = RolesGuard;
exports.RolesGuard = RolesGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [core_1.Reflector,
        identity_client_service_1.IdentityClientService])
], RolesGuard);
