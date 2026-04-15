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
exports.IdentityHealthController = void 0;
const openapi = require("@nestjs/swagger");
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const identity_client_service_1 = require("./identity-client.service");
let IdentityHealthController = class IdentityHealthController {
    constructor(identityClientService) {
        this.identityClientService = identityClientService;
    }
    async getIdentityHealth() {
        return {
            message: 'Identity dependency health fetched successfully',
            data: await this.identityClientService.getHealth(),
        };
    }
};
exports.IdentityHealthController = IdentityHealthController;
__decorate([
    (0, swagger_1.ApiOperation)({ summary: 'Check bakestake-identity dependency health' }),
    (0, swagger_1.ApiOkResponse)({
        description: 'Identity dependency health returned successfully.',
    }),
    (0, common_1.Get)('identity'),
    openapi.ApiResponse({ status: 200 }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], IdentityHealthController.prototype, "getIdentityHealth", null);
exports.IdentityHealthController = IdentityHealthController = __decorate([
    (0, swagger_1.ApiTags)('Identity Health'),
    (0, common_1.Controller)('health/dependencies'),
    __metadata("design:paramtypes", [identity_client_service_1.IdentityClientService])
], IdentityHealthController);
