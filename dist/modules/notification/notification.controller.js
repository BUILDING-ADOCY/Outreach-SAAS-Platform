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
exports.NotificationController = void 0;
const openapi = require("@nestjs/swagger");
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const current_bakery_decorator_1 = require("../../common/decorators/current-bakery.decorator");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const notification_severity_enum_1 = require("../../common/enums/notification-severity.enum");
const user_role_enum_1 = require("../../common/enums/user-role.enum");
const bakery_guard_1 = require("../../common/guards/bakery.guard");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
const query_notifications_dto_1 = require("./dto/query-notifications.dto");
const notification_service_1 = require("./notification.service");
let NotificationController = class NotificationController {
    constructor(notificationService) {
        this.notificationService = notificationService;
    }
    async listNotifications(bakeryId, user, query) {
        return {
            message: 'Notifications fetched successfully',
            data: await this.notificationService.listNotifications({
                bakeryId,
                userId: user.id,
                roles: user.roles?.length ? user.roles : user.role ? [user.role] : [],
                severity: query.severity,
                unreadOnly: query.unreadOnly,
                limit: query.limit,
            }),
        };
    }
    async markRead(bakeryId, notificationId) {
        return {
            message: 'Notification marked as read',
            data: await this.notificationService.markRead(bakeryId, notificationId),
        };
    }
    async acknowledgeNotification(bakeryId, userId, notificationId) {
        return {
            message: 'Notification acknowledged successfully',
            data: await this.notificationService.acknowledgeNotification(bakeryId, notificationId, userId),
        };
    }
    async resolveNotification(bakeryId, userId, notificationId) {
        return {
            message: 'Notification resolved successfully',
            data: await this.notificationService.resolveNotification(bakeryId, notificationId, userId),
        };
    }
};
exports.NotificationController = NotificationController;
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'List in-app operational notifications',
    }),
    (0, swagger_1.ApiQuery)({
        name: 'severity',
        required: false,
        enum: notification_severity_enum_1.NotificationSeverity,
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Notifications fetched successfully.' }),
    (0, common_1.Get)(),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)()),
    __param(2, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, query_notifications_dto_1.QueryNotificationsDto]),
    __metadata("design:returntype", Promise)
], NotificationController.prototype, "listNotifications", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Mark a notification as read',
    }),
    (0, swagger_1.ApiParam)({
        name: 'id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Notification marked as read.' }),
    (0, common_1.Patch)(':id/read'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], NotificationController.prototype, "markRead", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Acknowledge a notification',
    }),
    (0, swagger_1.ApiParam)({
        name: 'id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Notification acknowledged successfully.' }),
    (0, common_1.Patch)(':id/acknowledge'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], NotificationController.prototype, "acknowledgeNotification", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Resolve a notification',
    }),
    (0, swagger_1.ApiParam)({
        name: 'id',
        format: 'uuid',
    }),
    (0, swagger_1.ApiOkResponse)({ description: 'Notification resolved successfully.' }),
    (0, common_1.Patch)(':id/resolve'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String]),
    __metadata("design:returntype", Promise)
], NotificationController.prototype, "resolveNotification", null);
exports.NotificationController = NotificationController = __decorate([
    (0, swagger_1.ApiTags)('Notifications'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, bakery_guard_1.BakeryGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN, user_role_enum_1.UserRole.STAFF),
    (0, common_1.Controller)('notifications'),
    __metadata("design:paramtypes", [notification_service_1.NotificationService])
], NotificationController);
