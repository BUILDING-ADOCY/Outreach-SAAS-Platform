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
exports.CreateIdentityInviteDto = void 0;
const openapi = require("@nestjs/swagger");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const identity_contract_dto_1 = require("./identity-contract.dto");
class CreateIdentityInviteDto {
    static _OPENAPI_METADATA_FACTORY() {
        return { email: { required: true, type: () => String, format: "email" }, role: { required: true, enum: require("./identity-contract.dto").IdentityRole } };
    }
}
exports.CreateIdentityInviteDto = CreateIdentityInviteDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'staff@oakstreetbakery.test' }),
    (0, class_validator_1.IsEmail)(),
    __metadata("design:type", String)
], CreateIdentityInviteDto.prototype, "email", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        enum: [identity_contract_dto_1.IdentityRole.MERCHANT_ADMIN, identity_contract_dto_1.IdentityRole.MERCHANT_STAFF],
    }),
    (0, class_validator_1.IsEnum)(identity_contract_dto_1.IdentityRole),
    __metadata("design:type", String)
], CreateIdentityInviteDto.prototype, "role", void 0);
