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
exports.PosController = void 0;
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
const create_external_mapping_dto_1 = require("./dto/create-external-mapping.dto");
const create_pos_connection_dto_1 = require("./dto/create-pos-connection.dto");
const create_sync_job_dto_1 = require("./dto/create-sync-job.dto");
const update_pos_connection_dto_1 = require("./dto/update-pos-connection.dto");
const pos_service_1 = require("./pos.service");
let PosController = class PosController {
    constructor(posService) {
        this.posService = posService;
    }
    async listConnections(bakeryId) {
        return {
            message: 'POS connections fetched successfully',
            data: await this.posService.listConnections(bakeryId),
        };
    }
    async createConnection(bakeryId, actorIdentityUserId, dto, request) {
        return {
            message: 'POS connection created successfully',
            data: await this.posService.createConnection(bakeryId, dto, actorIdentityUserId, request.correlationId),
        };
    }
    async updateConnection(bakeryId, connectionId, actorIdentityUserId, dto, request) {
        return {
            message: 'POS connection updated successfully',
            data: await this.posService.updateConnection(bakeryId, connectionId, dto, actorIdentityUserId, request.correlationId),
        };
    }
    async createMapping(bakeryId, dto) {
        return {
            message: 'External mapping created successfully',
            data: await this.posService.createMapping(bakeryId, dto),
        };
    }
    async listMappings(bakeryId, connectionId) {
        return {
            message: 'External mappings fetched successfully',
            data: await this.posService.listMappings(bakeryId, connectionId),
        };
    }
    async createSyncJob(bakeryId, actorIdentityUserId, dto, request) {
        return {
            message: 'Sync job created successfully',
            data: await this.posService.createSyncJob(bakeryId, dto, actorIdentityUserId, request.correlationId),
        };
    }
};
exports.PosController = PosController;
__decorate([
    (0, swagger_1.ApiOkResponse)({ description: 'POS connections fetched successfully.' }),
    (0, common_1.Get)('connections'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], PosController.prototype, "listConnections", null);
__decorate([
    (0, swagger_1.ApiCreatedResponse)({ description: 'POS connection created successfully.' }),
    (0, common_1.Post)('connections'),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('identityUserId')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, create_pos_connection_dto_1.CreatePosConnectionDto, Object]),
    __metadata("design:returntype", Promise)
], PosController.prototype, "createConnection", null);
__decorate([
    (0, swagger_1.ApiOkResponse)({ description: 'POS connection updated successfully.' }),
    (0, common_1.Patch)('connections/:id'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, current_user_decorator_1.CurrentUser)('identityUserId')),
    __param(3, (0, common_1.Body)()),
    __param(4, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object, update_pos_connection_dto_1.UpdatePosConnectionDto, Object]),
    __metadata("design:returntype", Promise)
], PosController.prototype, "updateConnection", null);
__decorate([
    (0, swagger_1.ApiCreatedResponse)({ description: 'External mapping created successfully.' }),
    (0, common_1.Post)('mappings'),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, create_external_mapping_dto_1.CreateExternalMappingDto]),
    __metadata("design:returntype", Promise)
], PosController.prototype, "createMapping", null);
__decorate([
    (0, swagger_1.ApiOkResponse)({ description: 'External mappings fetched successfully.' }),
    (0, common_1.Get)('connections/:id/mappings'),
    openapi.ApiResponse({ status: 200 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], PosController.prototype, "listMappings", null);
__decorate([
    (0, swagger_1.ApiCreatedResponse)({ description: 'Sync job created successfully.' }),
    (0, common_1.Post)('sync-jobs'),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, current_bakery_decorator_1.CurrentBakery)()),
    __param(1, (0, current_user_decorator_1.CurrentUser)('identityUserId')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, create_sync_job_dto_1.CreateSyncJobDto, Object]),
    __metadata("design:returntype", Promise)
], PosController.prototype, "createSyncJob", null);
exports.PosController = PosController = __decorate([
    (0, swagger_1.ApiTags)('POS'),
    (0, common_1.Controller)('pos'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, bakery_guard_1.BakeryGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(user_role_enum_1.UserRole.OWNER, user_role_enum_1.UserRole.ADMIN),
    __metadata("design:paramtypes", [pos_service_1.PosService])
], PosController);
