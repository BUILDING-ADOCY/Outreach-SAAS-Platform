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
exports.CreatePublicOrderDto = exports.PublicOrderCustomerDto = void 0;
const openapi = require("@nestjs/swagger");
const class_transformer_1 = require("class-transformer");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const create_order_dto_1 = require("./create-order.dto");
class PublicOrderCustomerDto {
    static _OPENAPI_METADATA_FACTORY() {
        return { name: { required: true, type: () => String, minLength: 2, maxLength: 150 }, email: { required: false, type: () => String, format: "email" }, phone: { required: false, type: () => String, minLength: 7, maxLength: 32 }, addressLine1: { required: false, type: () => String, minLength: 2, maxLength: 255 }, addressLine2: { required: false, type: () => String, minLength: 2, maxLength: 255 }, city: { required: false, type: () => String, minLength: 2, maxLength: 100 }, state: { required: false, type: () => String, minLength: 2, maxLength: 100 }, country: { required: false, type: () => String, minLength: 2, maxLength: 100 }, postalCode: { required: false, type: () => String, minLength: 2, maxLength: 20 }, notes: { required: false, type: () => String, minLength: 2, maxLength: 2000 } };
    }
}
exports.PublicOrderCustomerDto = PublicOrderCustomerDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Emma Carter' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 150),
    __metadata("design:type", String)
], PublicOrderCustomerDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'emma@example.com' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEmail)(),
    __metadata("design:type", String)
], PublicOrderCustomerDto.prototype, "email", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '+14085550001' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(7, 32),
    __metadata("design:type", String)
], PublicOrderCustomerDto.prototype, "phone", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '45 Baker Street' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 255),
    __metadata("design:type", String)
], PublicOrderCustomerDto.prototype, "addressLine1", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Suite 4' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 255),
    __metadata("design:type", String)
], PublicOrderCustomerDto.prototype, "addressLine2", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'San Jose' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 100),
    __metadata("design:type", String)
], PublicOrderCustomerDto.prototype, "city", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'California' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 100),
    __metadata("design:type", String)
], PublicOrderCustomerDto.prototype, "state", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'United States' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 100),
    __metadata("design:type", String)
], PublicOrderCustomerDto.prototype, "country", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '95112' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 20),
    __metadata("design:type", String)
], PublicOrderCustomerDto.prototype, "postalCode", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Please call on arrival.' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Length)(2, 2000),
    __metadata("design:type", String)
], PublicOrderCustomerDto.prototype, "notes", void 0);
class CreatePublicOrderDto extends create_order_dto_1.CreateOrderDto {
    static _OPENAPI_METADATA_FACTORY() {
        return { customer: { required: true, type: () => require("./create-public-order.dto").PublicOrderCustomerDto } };
    }
}
exports.CreatePublicOrderDto = CreatePublicOrderDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        type: () => PublicOrderCustomerDto,
    }),
    (0, class_validator_1.IsObject)(),
    (0, class_validator_1.ValidateNested)(),
    (0, class_transformer_1.Type)(() => PublicOrderCustomerDto),
    __metadata("design:type", PublicOrderCustomerDto)
], CreatePublicOrderDto.prototype, "customer", void 0);
