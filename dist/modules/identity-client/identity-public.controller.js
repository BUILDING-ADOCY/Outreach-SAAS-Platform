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
exports.IdentityPublicController = void 0;
const openapi = require("@nestjs/swagger");
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const accept_identity_invite_dto_1 = require("./dto/accept-identity-invite.dto");
const identity_admin_service_1 = require("./identity-admin.service");
let IdentityPublicController = class IdentityPublicController {
    constructor(identityAdminService) {
        this.identityAdminService = identityAdminService;
    }
    async acceptInvite(dto, request) {
        return {
            message: 'Staff invite accepted successfully',
            data: await this.identityAdminService.acceptInvite(dto, request.correlationId),
        };
    }
};
exports.IdentityPublicController = IdentityPublicController;
__decorate([
    (0, swagger_1.ApiOperation)({ summary: 'Accept an identity invite' }),
    (0, swagger_1.ApiBody)({ type: accept_identity_invite_dto_1.AcceptIdentityInviteDto }),
    (0, swagger_1.ApiOkResponse)({ description: 'Staff invite accepted successfully.' }),
    (0, common_1.Post)('invites/accept'),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [accept_identity_invite_dto_1.AcceptIdentityInviteDto, Object]),
    __metadata("design:returntype", Promise)
], IdentityPublicController.prototype, "acceptInvite", null);
exports.IdentityPublicController = IdentityPublicController = __decorate([
    (0, swagger_1.ApiTags)('Identity'),
    (0, common_1.Controller)('identity'),
    __metadata("design:paramtypes", [identity_admin_service_1.IdentityAdminService])
], IdentityPublicController);
