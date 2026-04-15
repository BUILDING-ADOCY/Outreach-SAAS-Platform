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
exports.RegisterDto = void 0;
const openapi = require("@nestjs/swagger");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
class RegisterDto {
    static _OPENAPI_METADATA_FACTORY() {
        return { bakeryName: { required: true, type: () => String, minLength: 2, maxLength: 150 }, ownerName: { required: true, type: () => String, minLength: 2, maxLength: 120 }, email: { required: true, type: () => String, format: "email" }, password: { required: true, type: () => String, pattern: "/^(?=.*[A-Za-z])(?=.*\\d).{12,}$/" }, phone: { required: true, type: () => String, minLength: 7, maxLength: 20 } };
    }
}
exports.RegisterDto = RegisterDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        example: 'Sweet Crumbs Bakery',
    }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 150),
    __metadata("design:type", String)
], RegisterDto.prototype, "bakeryName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        example: 'Ava Bennett',
    }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 120),
    __metadata("design:type", String)
], RegisterDto.prototype, "ownerName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        example: 'owner@sweetcrumbs.test',
    }),
    (0, class_validator_1.IsEmail)(),
    __metadata("design:type", String)
], RegisterDto.prototype, "email", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        example: 'StrongPassword123!',
        minLength: 12,
    }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.Matches)(/^(?=.*[A-Za-z])(?=.*\d).{12,}$/, {
        message: 'password must be at least 12 characters long and include letters and numbers',
    }),
    __metadata("design:type", String)
], RegisterDto.prototype, "password", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        example: '+14085551234',
    }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(7, 20),
    __metadata("design:type", String)
], RegisterDto.prototype, "phone", void 0);
