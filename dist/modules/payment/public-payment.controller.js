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
exports.PublicPaymentController = void 0;
const openapi = require("@nestjs/swagger");
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const common_2 = require("@nestjs/common");
const bakery_service_1 = require("../bakery/bakery.service");
const idempotent_decorator_1 = require("../../common/decorators/idempotent.decorator");
const create_payment_intent_dto_1 = require("./dto/create-payment-intent.dto");
const verify_payment_dto_1 = require("./dto/verify-payment.dto");
const payment_service_1 = require("./payment.service");
let PublicPaymentController = class PublicPaymentController {
    constructor(bakeryService, paymentService) {
        this.bakeryService = bakeryService;
        this.paymentService = paymentService;
    }
    async createPublicPaymentIntent(slug, dto, request) {
        const bakery = await this.bakeryService.getActiveBakeryBySlug(slug);
        if (!bakery.settings?.allowOnlineOrders) {
            throw new common_2.BadRequestException('Online ordering is disabled for this bakery');
        }
        return {
            message: 'Public storefront payment intent created successfully',
            data: await this.paymentService.createPaymentIntent(bakery.id, dto, undefined, request.correlationId),
        };
    }
    async verifyPublicPayment(slug, dto, request) {
        const bakery = await this.bakeryService.getActiveBakeryBySlug(slug);
        return {
            message: 'Public storefront payment verified successfully',
            data: await this.paymentService.verifyPayment(bakery.id, dto, undefined, request.correlationId),
        };
    }
};
exports.PublicPaymentController = PublicPaymentController;
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Create a public storefront payment intent',
    }),
    (0, swagger_1.ApiParam)({
        name: 'slug',
        description: 'Bakery slug',
        example: 'sweet-crumbs',
    }),
    (0, swagger_1.ApiBody)({ type: create_payment_intent_dto_1.CreatePaymentIntentDto }),
    (0, swagger_1.ApiCreatedResponse)({
        description: 'Public storefront payment intent created successfully.',
    }),
    (0, common_1.Post)('intents'),
    (0, idempotent_decorator_1.Idempotent)({ scope: 'storefront:payments:create-intent' }),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, common_1.Param)('slug')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, create_payment_intent_dto_1.CreatePaymentIntentDto, Object]),
    __metadata("design:returntype", Promise)
], PublicPaymentController.prototype, "createPublicPaymentIntent", null);
__decorate([
    (0, swagger_1.ApiOperation)({
        summary: 'Verify a public storefront payment',
    }),
    (0, swagger_1.ApiParam)({
        name: 'slug',
        description: 'Bakery slug',
        example: 'sweet-crumbs',
    }),
    (0, swagger_1.ApiBody)({ type: verify_payment_dto_1.VerifyPaymentDto }),
    (0, swagger_1.ApiOkResponse)({
        description: 'Public storefront payment verified successfully.',
    }),
    (0, common_1.Post)('verify'),
    openapi.ApiResponse({ status: 201 }),
    __param(0, (0, common_1.Param)('slug')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, verify_payment_dto_1.VerifyPaymentDto, Object]),
    __metadata("design:returntype", Promise)
], PublicPaymentController.prototype, "verifyPublicPayment", null);
exports.PublicPaymentController = PublicPaymentController = __decorate([
    (0, swagger_1.ApiTags)('Public Storefront Payments'),
    (0, common_1.Controller)('public/bakeries/:slug/payments'),
    __metadata("design:paramtypes", [bakery_service_1.BakeryService,
        payment_service_1.PaymentService])
], PublicPaymentController);
