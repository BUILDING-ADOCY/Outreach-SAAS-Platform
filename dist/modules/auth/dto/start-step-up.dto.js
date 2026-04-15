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
exports.StartStepUpDto = exports.StepUpChannel = void 0;
const openapi = require("@nestjs/swagger");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const identity_contract_dto_1 = require("../../identity-client/dto/identity-contract.dto");
var StepUpChannel;
(function (StepUpChannel) {
    StepUpChannel["EMAIL"] = "email";
    StepUpChannel["SMS"] = "sms";
    StepUpChannel["WHATSAPP"] = "whatsapp";
})(StepUpChannel || (exports.StepUpChannel = StepUpChannel = {}));
class StartStepUpDto {
    static _OPENAPI_METADATA_FACTORY() {
        return { channel: { required: true, enum: require("./start-step-up.dto").StepUpChannel }, purpose: { required: true, enum: require("../../identity-client/dto/identity-contract.dto").VerificationPurpose }, target: { required: false, type: () => String } };
    }
}
exports.StartStepUpDto = StartStepUpDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        enum: StepUpChannel,
        example: StepUpChannel.EMAIL,
    }),
    (0, class_validator_1.IsEnum)(StepUpChannel),
    __metadata("design:type", String)
], StartStepUpDto.prototype, "channel", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        enum: identity_contract_dto_1.VerificationPurpose,
        example: identity_contract_dto_1.VerificationPurpose.CHANGE_PRIMARY_EMAIL,
    }),
    (0, class_validator_1.IsEnum)(identity_contract_dto_1.VerificationPurpose),
    __metadata("design:type", String)
], StartStepUpDto.prototype, "purpose", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: 'owner@sweetcrumbs.test',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], StartStepUpDto.prototype, "target", void 0);
