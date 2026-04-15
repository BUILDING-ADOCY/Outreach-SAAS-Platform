"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BakeryGuard = void 0;
const common_1 = require("@nestjs/common");
const user_role_enum_1 = require("../enums/user-role.enum");
let BakeryGuard = class BakeryGuard {
    canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const user = request.user;
        if (!user) {
            throw new common_1.UnauthorizedException('Authentication required');
        }
        if (!user.bakeryId) {
            throw new common_1.ForbiddenException('Bakery context is missing for this user');
        }
        if (user.role === user_role_enum_1.UserRole.PLATFORM_ADMIN) {
            return true;
        }
        const body = request.body;
        const bakeryIdInBody = body?.['bakeryId'];
        const bakeryIdInQuery = request.query['bakeryId'];
        const bodyBakeryId = typeof bakeryIdInBody === 'string' ? bakeryIdInBody : undefined;
        const queryBakeryId = typeof bakeryIdInQuery === 'string' ? bakeryIdInQuery : undefined;
        const requestBakeryId = request.params.bakeryId ?? bodyBakeryId ?? queryBakeryId;
        if (requestBakeryId && requestBakeryId !== user.bakeryId) {
            throw new common_1.ForbiddenException('Cross-bakery access is not allowed');
        }
        return true;
    }
};
exports.BakeryGuard = BakeryGuard;
exports.BakeryGuard = BakeryGuard = __decorate([
    (0, common_1.Injectable)()
], BakeryGuard);
